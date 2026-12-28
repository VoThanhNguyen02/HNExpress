using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using HNExpress.Api.Contracts;
using HNExpress.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize]
[EnableRateLimiting("auth")]
[Route("api/ai")]
public class AiChatController(
    AppDbContext db,
    IConfiguration configuration,
    IHttpClientFactory httpClientFactory,
    ILogger<AiChatController> logger) : ControllerBase
{
    [HttpPost("chat")]
    public async Task<ActionResult> Chat(AiChatRequest request, CancellationToken cancellationToken)
    {
        var apiKey = configuration["Gemini:ApiKey"]?.Trim();
        if (string.IsNullOrWhiteSpace(apiKey))
            return Ok(new { reply = (string?)null, mode = "fallback", reason = "missing_key" });

        var model = configuration["Gemini:Model"]?.Trim();
        if (string.IsNullOrWhiteSpace(model))
            model = "gemini-helium";

        if (!ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        var message = request.Message.Trim();
        var userName = User.FindFirstValue(ClaimTypes.Name) ?? "Bạn";
        var isStaff = User.IsInRole("ADMIN") ||
                      User.IsInRole("DISPATCHER") ||
                      User.IsInRole("WAREHOUSE_STAFF");
        var roleSummary = string.Join(", ", User.FindAll(ClaimTypes.Role).Select(r => r.Value));

        var contextBuilder = new StringBuilder();
        contextBuilder.AppendLine($"Người dùng hiện tại: {userName} (Vai trò: {roleSummary}).");

        if (isStaff)
        {
            var todayUtc = DateTime.UtcNow.AddHours(7).Date.AddHours(-7);
            var totalOrders = await db.Orders.CountAsync(cancellationToken);
            var created = await db.Orders.CountAsync(o => o.CurrentStatus == "CREATED", cancellationToken);
            var outForDelivery = await db.Orders.CountAsync(o => o.CurrentStatus == "OUT_FOR_DELIVERY", cancellationToken);
            var delivered = await db.Orders.CountAsync(o => o.CurrentStatus == "DELIVERED", cancellationToken);
            var failed = await db.Orders.CountAsync(
                o => o.CurrentStatus == "DELIVERY_FAILED" || o.CurrentStatus == "RETURNING",
                cancellationToken);
            var todayOrders = await db.Orders.CountAsync(o => o.CreatedAtUtc >= todayUtc, cancellationToken);

            contextBuilder.AppendLine(
                $"Thống kê hệ thống thật: Tổng {totalOrders} đơn, hôm nay {todayOrders} đơn, mới tạo chờ phân công {created}, đang giao {outForDelivery}, giao thành công {delivered}, thất bại/đang hoàn {failed}.");
        }
        else
        {
            var myOrders = await db.Orders.AsNoTracking()
                .Where(o => o.Customer.UserId == userId)
                .OrderByDescending(o => o.CreatedAtUtc)
                .Take(5)
                .Select(o => new { o.TrackingNumber, o.CurrentStatus, o.ReceiverName, o.CodAmount })
                .ToListAsync(cancellationToken);

            if (myOrders.Count > 0)
            {
                contextBuilder.AppendLine("Các đơn gần nhất của khách hàng này:");
                foreach (var o in myOrders)
                {
                    contextBuilder.AppendLine($"- {o.TrackingNumber}: {o.CurrentStatus}, người nhận {o.ReceiverName}, COD {o.CodAmount:N0}₫");
                }
            }
            else
            {
                contextBuilder.AppendLine("Khách hàng này chưa có đơn hàng nào.");
            }
        }

        var codeMatch = Regex.Match(message.ToUpperInvariant(), @"\bHNX[A-Z0-9-]{6,35}\b");
        if (codeMatch.Success)
        {
            var code = codeMatch.Value;
            var order = await db.Orders.AsNoTracking()
                .Where(o => o.TrackingNumber.ToUpper() == code)
                .Select(o => new
                {
                    o.Id,
                    o.TrackingNumber,
                    o.CurrentStatus,
                    o.ServiceType,
                    o.TotalWeight,
                    o.ReceiverName,
                    o.ReceiverPhone,
                    o.ReceiverAddress,
                    o.UpdatedAtUtc
                })
                .SingleOrDefaultAsync(cancellationToken);

            if (order is not null)
            {
                var shipper = await db.ShipperAssignments.AsNoTracking()
                    .Where(a => a.OrderId == order.Id &&
                                a.AssignmentStatus != "CANCELLED" &&
                                a.AssignmentStatus != "REJECTED")
                    .OrderByDescending(a => a.AssignedAtUtc)
                    .Select(a => new { a.Shipper.ShipperCode, a.Shipper.User.FullName })
                    .FirstOrDefaultAsync(cancellationToken);

                contextBuilder.AppendLine(
                    $"Kết quả tra cứu vận đơn {order.TrackingNumber}: trạng thái={order.CurrentStatus}, dịch vụ={order.ServiceType}, nặng={order.TotalWeight}kg, người nhận={order.ReceiverName}, SĐT đã che={MaskPhone(order.ReceiverPhone)}, địa chỉ đã che={MaskAddress(order.ReceiverAddress)}, shipper={(shipper is null ? "Chưa phân công" : $"{shipper.FullName} ({shipper.ShipperCode})")}.");
            }
            else
            {
                contextBuilder.AppendLine($"Không tìm thấy vận đơn có mã {code} trong cơ sở dữ liệu.");
            }
        }

        var systemInstruction = $"""
            Bạn là Trợ lý AI chính thức của hệ thống giao nhận HN Express.
            Hãy trả lời ngắn gọn, thân thiện, rõ ràng bằng tiếng Việt (không dùng bảng markdown phức tạp, không lộ dữ liệu nhạy cảm hay số điện thoại đầy đủ).
            Chỉ dùng dữ liệu thật được cung cấp bên dưới; nếu không có thông tin thì nói rõ là chưa có dữ liệu.

            Quy định & bảng giá HN Express:
            - Trọng lượng tính cước = MAX(cân nặng thực tế, Dài x Rộng x Cao / 6000 cm).
            - Gói Tiêu chuẩn (STANDARD): 20.000₫ cho 0.5kg đầu, mỗi 0.5kg tiếp theo +5.000₫.
            - Gói Nhanh (EXPRESS): 32.000₫ cho 0.5kg đầu, mỗi 0.5kg tiếp theo +8.000₫.
            - Gói Hỏa tốc (SAME_DAY): 48.000₫ cho 0.5kg đầu, mỗi 0.5kg tiếp theo +12.000₫.
            - Bảo hiểm hàng giá trị cao: đơn khai giá từ 1.000.000₫ cộng thêm 0.5% giá trị khai báo.
            - Giao thất bại tối đa 3 lần; lần 3 tự động chuyển Đang hoàn hàng (RETURNING).
            - COD đối soát 2 bước: (1) Shipper thu tiền và nộp về công ty, (2) Kế toán xác nhận trả lại cho shop.
            - Tài khoản đăng ký bằng email cần cập nhật SĐT (10 số bắt đầu bằng 0) trong Hồ sơ cá nhân trước khi tạo đơn hàng.
            - Kích hoạt App Shipper bằng mã QR dùng 1 lần (hạn 24h) trong trang Shipper.
            - Khi giao xong trên App Shipper có Bằng chứng giao hàng (POD): ảnh chụp kiện hàng, chữ ký khách và tọa độ GPS.
            - Đổi mật khẩu trên web: bấm vào avatar góc phải trên -> chọn "Đổi mật khẩu" -> nhập mật khẩu hiện tại, mật khẩu mới (tối thiểu 8 ký tự) và xác nhận.
            - Cập nhật hồ sơ / SĐT / ảnh đại diện (avatar): bấm vào avatar góc phải trên -> chọn "Thông tin tài khoản" -> bấm biểu tượng máy ảnh hoặc nút "Tải ảnh đại diện" (JPG/PNG/WebP, tự cắt vuông & nén).

            Ngữ cảnh dữ liệu thật hiện tại:
            {contextBuilder}
            """;

        try
        {
            var client = httpClientFactory.CreateClient();
            client.Timeout = TimeSpan.FromSeconds(25);

            var payload = new
            {
                model,
                system_instruction = systemInstruction,
                input = message,
                generation_config = new { thinking_level = "low" },
                store = false
            };

            using var httpReq = new HttpRequestMessage(
                HttpMethod.Post,
                "https://generativelanguage.googleapis.com/v1/interactions");
            httpReq.Headers.Add("x-goog-api-key", apiKey);
            httpReq.Content = new StringContent(
                JsonSerializer.Serialize(payload),
                Encoding.UTF8,
                "application/json");

            using var resp = await client.SendAsync(httpReq, cancellationToken);
            var rawJson = await resp.Content.ReadAsStringAsync(cancellationToken);

            if (!resp.IsSuccessStatusCode)
            {
                logger.LogWarning("Gemini API returned {StatusCode}", (int)resp.StatusCode);
                return Ok(new { reply = (string?)null, mode = "fallback", reason = $"http_{(int)resp.StatusCode}" });
            }

            using var doc = JsonDocument.Parse(rawJson);
            var text = ExtractModelText(doc.RootElement);
            if (string.IsNullOrWhiteSpace(text))
                return Ok(new { reply = (string?)null, mode = "fallback", reason = "empty_response" });

            return Ok(new { reply = text.Trim(), mode = "ai", model });
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Gemini API call failed; falling back to rule-based bot.");
            return Ok(new { reply = (string?)null, mode = "fallback", reason = "exception" });
        }
    }

    private static string ExtractModelText(JsonElement root)
    {
        var sb = new StringBuilder();
        if (root.TryGetProperty("steps", out var steps) && steps.ValueKind == JsonValueKind.Array)
        {
            foreach (var step in steps.EnumerateArray())
            {
                if (!step.TryGetProperty("type", out var typeProp) || typeProp.GetString() != "model_output")
                    continue;
                if (!step.TryGetProperty("content", out var content) || content.ValueKind != JsonValueKind.Array)
                    continue;
                foreach (var item in content.EnumerateArray())
                {
                    if (item.TryGetProperty("type", out var itemType) &&
                        itemType.GetString() == "text" &&
                        item.TryGetProperty("text", out var textProp))
                    {
                        sb.Append(textProp.GetString());
                    }
                }
            }
        }
        return sb.ToString();
    }

    private static string? MaskPhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone) || phone.Length < 7) return phone;
        return $"{phone[..3]}****{phone[^3..]}";
    }

    private static string MaskAddress(string? address)
    {
        if (string.IsNullOrWhiteSpace(address)) return "-";
        var trimmed = address.Trim();
        if (trimmed.Length <= 10) return trimmed;
        return $"***{trimmed[^10..]}";
    }
}
