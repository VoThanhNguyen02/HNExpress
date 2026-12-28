using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using HNExpress.Api.Contracts;
using HNExpress.Api.Data;
using HNExpress.Api.Models;
using HNExpress.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize(Roles = "SHIPPER")]
[Route("api/shipper")]
public class ShipperAppController(
    AppDbContext db,
    IPasswordHasher<User> passwordHasher,
    RealtimeNotifier realtime) : ControllerBase
{
    private static readonly string[] TerminalStatuses = ["DELIVERED", "RETURNED", "CANCELLED"];
    private const int MaxPodDataUrlLength = 900_000;
    private static readonly Dictionary<string, string> FailReasonLabels = new(StringComparer.OrdinalIgnoreCase)
    {
        ["NO_ANSWER"] = "Khách không nghe máy",
        ["RESCHEDULED"] = "Khách hẹn giao lại sau",
        ["WRONG_ADDRESS"] = "Sai địa chỉ / không tìm thấy nhà",
        ["REFUSED"] = "Khách từ chối nhận hàng",
        ["OTHER"] = "Lý do khác"
    };
    private static readonly string[] AllowedPodPrefixes =
    [
        "data:image/jpeg;base64,",
        "data:image/png;base64,",
        "data:image/webp;base64,"
    ];

    private static string? ValidatePodImage(string? value, string label, out string? error)
    {
        error = null;
        if (string.IsNullOrWhiteSpace(value)) return null;
        var trimmed = value.Trim();
        if (trimmed.Length > MaxPodDataUrlLength)
        {
            error = $"{label} quá lớn (vui lòng chụp/vẽ lại để dung lượng nhỏ hơn 650 KB).";
            return null;
        }
        if (!AllowedPodPrefixes.Any(p => trimmed.StartsWith(p, StringComparison.OrdinalIgnoreCase)))
        {
            error = $"{label} chỉ hỗ trợ định dạng JPG, PNG hoặc WebP.";
            return null;
        }
        return trimmed;
    }

    [HttpGet("me")]
    public async Task<ActionResult> GetProfile(CancellationToken cancellationToken)
    {
        var shipper = await GetCurrentShipperAsync(cancellationToken);
        if (shipper is null)
            return NotFound(new { message = "Tài khoản chưa có hồ sơ shipper." });

        var todayUtc = DateTime.UtcNow.Date;

        var activeOrders = await db.ShipperAssignments.CountAsync(
            a => a.ShipperId == shipper.Id &&
                 (a.AssignmentStatus == "ASSIGNED" || a.AssignmentStatus == "ACCEPTED"),
            cancellationToken);

        var completedToday = await db.ShipperAssignments.CountAsync(
            a => a.ShipperId == shipper.Id &&
                 a.AssignmentStatus == "COMPLETED" &&
                 a.CompletedAtUtc >= todayUtc,
            cancellationToken);

        var codCollectedToday = await db.CodTransactions
            .Where(t => t.ShipperId == shipper.Id &&
                        t.TransactionType == "COLLECTED_FROM_RECEIVER" &&
                        t.Status != "CANCELLED" &&
                        t.CollectedAtUtc >= todayUtc)
            .SumAsync(t => (decimal?)t.Amount, cancellationToken) ?? 0m;

        var totalCodHolding = await db.CodTransactions
            .Where(t => t.ShipperId == shipper.Id &&
                        t.TransactionType == "COLLECTED_FROM_RECEIVER" &&
                        t.Status == "CONFIRMED" &&
                        t.ReconciledAtUtc == null)
            .SumAsync(t => (decimal?)t.Amount, cancellationToken) ?? 0m;

        return Ok(new
        {
            shipper.Id,
            shipper.ShipperCode,
            shipper.User.FullName,
            shipper.User.Email,
            shipper.User.Phone,
            shipper.VehicleType,
            shipper.LicensePlate,
            shipper.WorkingStatus,
            ActiveOrders = activeOrders,
            CompletedToday = completedToday,
            CodCollectedToday = codCollectedToday,
            TotalCodHolding = totalCodHolding
        });
    }

    [HttpPost("status")]
    public async Task<ActionResult> UpdateWorkingStatus(
        UpdateShipperStatusRequest request,
        CancellationToken cancellationToken)
    {
        var shipper = await GetCurrentShipperAsync(cancellationToken);
        if (shipper is null)
            return NotFound(new { message = "Tài khoản chưa có hồ sơ shipper." });

        if (shipper.WorkingStatus == "SUSPENDED")
            return BadRequest(new { message = "Tài khoản đang tạm khóa, không thể đổi trạng thái." });

        var next = request.WorkingStatus.Trim().ToUpperInvariant();
        if (next != "AVAILABLE" && next != "OFFLINE")
            return BadRequest(new { message = "Shipper chỉ được chuyển giữa AVAILABLE và OFFLINE." });

        shipper.WorkingStatus = next;
        await db.SaveChangesAsync(cancellationToken);
        await realtime.NotifyShippersChangedAsync(shipper.UserId, "status_changed");

        return Ok(new { shipper.WorkingStatus });
    }

    [HttpGet("orders")]
    public async Task<ActionResult> GetAssignedOrders(CancellationToken cancellationToken)
    {
        var shipper = await GetCurrentShipperAsync(cancellationToken);
        if (shipper is null)
            return NotFound(new { message = "Tài khoản chưa có hồ sơ shipper." });

        var orders = await db.ShipperAssignments.AsNoTracking()
            .Where(a => a.ShipperId == shipper.Id &&
                        a.AssignmentStatus != "REJECTED" &&
                        (a.AssignmentStatus != "CANCELLED" || a.Order.CurrentStatus == "CANCELLED"))
            .OrderByDescending(a => a.AssignedAtUtc)
            .Select(a => new
            {
                a.Id,
                a.OrderId,
                a.AssignmentStatus,
                a.AssignedAtUtc,
                a.AcceptedAtUtc,
                a.CompletedAtUtc,
                a.Order.TrackingNumber,
                a.Order.ShopOrderCode,
                a.Order.SenderName,
                a.Order.SenderPhone,
                a.Order.SenderAddress,
                a.Order.ReceiverName,
                a.Order.ReceiverPhone,
                a.Order.ReceiverAddress,
                a.Order.ServiceType,
                a.Order.CurrentStatus,
                a.Order.TotalWeight,
                a.Order.ShippingFee,
                a.Order.CodAmount,
                a.Order.Note,
                ItemSummary = a.Order.Items.Select(i => i.ItemName).FirstOrDefault() ?? "-",
                AttemptCount = db.DeliveryAttempts.Count(d => d.OrderId == a.OrderId)
            })
            .ToListAsync(cancellationToken);

        return Ok(orders);
    }

    [HttpPost("orders/{orderId:long:min(1)}/accept")]
    public async Task<ActionResult> AcceptOrder(ulong orderId, CancellationToken cancellationToken)
    {
        var shipper = await GetCurrentShipperAsync(cancellationToken);
        if (shipper is null) return NotFound();

        var assignment = await GetActiveAssignmentAsync(orderId, shipper.Id, cancellationToken);
        if (assignment is null) return NotFound(new { message = "Không tìm thấy nhiệm vụ cho đơn này." });

        if (assignment.AssignmentStatus == "ACCEPTED")
            return Ok(new { assignment.AssignmentStatus });

        var now = DateTime.UtcNow;
        assignment.AssignmentStatus = "ACCEPTED";
        assignment.AcceptedAtUtc = now;

        if (shipper.WorkingStatus == "AVAILABLE")
            shipper.WorkingStatus = "BUSY";

        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = orderId,
            ChangedByUserId = shipper.UserId,
            PreviousStatus = assignment.Order.CurrentStatus,
            NewStatus = assignment.Order.CurrentStatus,
            Note = $"Shipper {shipper.User.FullName} ({shipper.ShipperCode}) đã nhận đơn",
            CreatedAtUtc = now
        });

        await db.SaveChangesAsync(cancellationToken);
        await realtime.NotifyOrderChangedAsync(orderId, "accepted", includeShippersTopic: true);
        return Ok(new { assignment.AssignmentStatus, assignment.AcceptedAtUtc });
    }

    [HttpPost("orders/{orderId:long:min(1)}/reject")]
    public async Task<ActionResult> RejectOrder(ulong orderId, CancellationToken cancellationToken)
    {
        var shipper = await GetCurrentShipperAsync(cancellationToken);
        if (shipper is null) return NotFound();

        var assignment = await GetActiveAssignmentAsync(orderId, shipper.Id, cancellationToken);
        if (assignment is null) return NotFound(new { message = "Không tìm thấy nhiệm vụ cho đơn này." });

        if (assignment.AssignmentStatus == "ACCEPTED")
            return BadRequest(new { message = "Đã nhận đơn rồi, vui lòng liên hệ điều phối để đổi shipper." });

        var now = DateTime.UtcNow;
        assignment.AssignmentStatus = "REJECTED";
        assignment.CompletedAtUtc = now;

        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = orderId,
            ChangedByUserId = shipper.UserId,
            PreviousStatus = assignment.Order.CurrentStatus,
            NewStatus = assignment.Order.CurrentStatus,
            Note = $"Shipper {shipper.User.FullName} ({shipper.ShipperCode}) đã từ chối nhận đơn",
            CreatedAtUtc = now
        });

        await FreeShipperIfIdleAsync(shipper, orderId, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        await realtime.NotifyOrderChangedAsync(
            orderId,
            "rejected",
            extraUserIds: [shipper.UserId],
            includeShippersTopic: true);

        return Ok(new { assignment.AssignmentStatus });
    }

    [HttpPost("orders/{orderId:long:min(1)}/pickup")]
    public async Task<ActionResult> ConfirmPickup(ulong orderId, CancellationToken cancellationToken)
    {
        var shipper = await GetCurrentShipperAsync(cancellationToken);
        if (shipper is null) return NotFound();

        var assignment = await GetActiveAssignmentAsync(orderId, shipper.Id, cancellationToken);
        if (assignment is null) return NotFound(new { message = "Không tìm thấy nhiệm vụ cho đơn này." });

        if (TerminalStatuses.Contains(assignment.Order.CurrentStatus))
            return BadRequest(new { message = "Đơn đã kết thúc." });

        var now = DateTime.UtcNow;
        var prev = assignment.Order.CurrentStatus;
        assignment.Order.CurrentStatus = "PICKED_UP";
        assignment.Order.UpdatedAtUtc = now;

        if (assignment.AssignmentStatus == "ASSIGNED")
        {
            assignment.AssignmentStatus = "ACCEPTED";
            assignment.AcceptedAtUtc = now;
        }
        if (shipper.WorkingStatus == "AVAILABLE")
            shipper.WorkingStatus = "BUSY";

        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = orderId,
            ChangedByUserId = shipper.UserId,
            PreviousStatus = prev,
            NewStatus = "PICKED_UP",
            Note = $"Shipper {shipper.User.FullName} ({shipper.ShipperCode}) đã lấy hàng",
            CreatedAtUtc = now
        });

        await db.SaveChangesAsync(cancellationToken);
        await realtime.NotifyOrderChangedAsync(orderId, "picked_up", includeShippersTopic: true);
        return Ok(new { assignment.Order.CurrentStatus });
    }

    [HttpPost("orders/{orderId:long:min(1)}/out-for-delivery")]
    public async Task<ActionResult> StartDelivery(ulong orderId, CancellationToken cancellationToken)
    {
        var shipper = await GetCurrentShipperAsync(cancellationToken);
        if (shipper is null) return NotFound();

        var assignment = await GetActiveAssignmentAsync(orderId, shipper.Id, cancellationToken);
        if (assignment is null) return NotFound(new { message = "Không tìm thấy nhiệm vụ cho đơn này." });

        if (TerminalStatuses.Contains(assignment.Order.CurrentStatus))
            return BadRequest(new { message = "Đơn đã kết thúc." });

        var now = DateTime.UtcNow;
        var prev = assignment.Order.CurrentStatus;
        assignment.Order.CurrentStatus = "OUT_FOR_DELIVERY";
        assignment.Order.UpdatedAtUtc = now;

        if (assignment.AssignmentStatus == "ASSIGNED")
        {
            assignment.AssignmentStatus = "ACCEPTED";
            assignment.AcceptedAtUtc = now;
        }
        if (shipper.WorkingStatus == "AVAILABLE")
            shipper.WorkingStatus = "BUSY";

        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = orderId,
            ChangedByUserId = shipper.UserId,
            PreviousStatus = prev,
            NewStatus = "OUT_FOR_DELIVERY",
            Note = $"Shipper {shipper.User.FullName} ({shipper.ShipperCode}) đang đi giao hàng",
            CreatedAtUtc = now
        });

        await db.SaveChangesAsync(cancellationToken);
        await realtime.NotifyOrderChangedAsync(orderId, "out_for_delivery", includeShippersTopic: true);
        return Ok(new { assignment.Order.CurrentStatus });
    }

    [HttpPost("orders/{orderId:long:min(1)}/deliver")]
    public async Task<ActionResult> DeliverOrder(
        ulong orderId,
        ShipperDeliverRequest request,
        CancellationToken cancellationToken)
    {
        var shipper = await GetCurrentShipperAsync(cancellationToken);
        if (shipper is null) return NotFound();

        var proofImageUrl = ValidatePodImage(request.ProofImageUrl, "Ảnh giao hàng", out var proofError);
        if (proofError is not null)
            return BadRequest(new { message = proofError });

        var signatureUrl = ValidatePodImage(request.SignatureUrl, "Chữ ký khách hàng", out var sigError);
        if (sigError is not null)
            return BadRequest(new { message = sigError });

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var assignment = await GetActiveAssignmentAsync(orderId, shipper.Id, cancellationToken);
        if (assignment is null) return NotFound(new { message = "Không tìm thấy nhiệm vụ cho đơn này." });

        var order = assignment.Order;
        if (TerminalStatuses.Contains(order.CurrentStatus))
            return BadRequest(new { message = "Đơn đã kết thúc." });

        var now = DateTime.UtcNow;
        var existingAttempts = await db.DeliveryAttempts.CountAsync(d => d.OrderId == orderId, cancellationToken);
        if (existingAttempts >= 3)
            return BadRequest(new { message = "Đơn đã vượt quá 3 lần giao." });

        var attemptNumber = (byte)(existingAttempts + 1);
        var prev = order.CurrentStatus;

        order.CurrentStatus = "DELIVERED";
        order.UpdatedAtUtc = now;
        assignment.AssignmentStatus = "COMPLETED";
        assignment.AcceptedAtUtc ??= now;
        assignment.CompletedAtUtc = now;

        db.DeliveryAttempts.Add(new DeliveryAttempt
        {
            OrderId = orderId,
            ShipperId = shipper.Id,
            AttemptNumber = attemptNumber,
            Result = "DELIVERED",
            ProofImageUrl = proofImageUrl,
            SignatureUrl = signatureUrl,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            AttemptedAtUtc = now
        });

        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = orderId,
            ChangedByUserId = shipper.UserId,
            PreviousStatus = prev,
            NewStatus = "DELIVERED",
            Note = string.IsNullOrWhiteSpace(request.Note)
                ? $"Giao thành công bởi {shipper.User.FullName} ({shipper.ShipperCode}) - lần {attemptNumber}"
                : $"Giao thành công bởi {shipper.User.FullName}: {request.Note.Trim()}",
            CreatedAtUtc = now
        });

        if (order.CodAmount > 0)
        {
            db.CodTransactions.Add(new CodTransaction
            {
                OrderId = orderId,
                ShipperId = shipper.Id,
                TransactionType = "COLLECTED_FROM_RECEIVER",
                Amount = order.CodAmount,
                Status = "CONFIRMED",
                ReferenceCode = $"COD-{orderId}-{now:yyMMddHHmmss}",
                CollectedAtUtc = now,
                CreatedAtUtc = now
            });
        }

        await FreeShipperIfIdleAsync(shipper, orderId, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await realtime.NotifyOrderChangedAsync(
            orderId,
            "delivered",
            extraUserIds: [shipper.UserId],
            includeShippersTopic: true,
            includeCodTopic: order.CodAmount > 0);

        return Ok(new { order.CurrentStatus, AttemptNumber = attemptNumber, CodCollected = order.CodAmount });
    }

    [HttpPost("orders/{orderId:long:min(1)}/fail")]
    public async Task<ActionResult> FailDelivery(
        ulong orderId,
        ShipperFailDeliveryRequest request,
        CancellationToken cancellationToken)
    {
        var shipper = await GetCurrentShipperAsync(cancellationToken);
        if (shipper is null) return NotFound();

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var assignment = await GetActiveAssignmentAsync(orderId, shipper.Id, cancellationToken);
        if (assignment is null) return NotFound(new { message = "Không tìm thấy nhiệm vụ cho đơn này." });

        var order = assignment.Order;
        if (TerminalStatuses.Contains(order.CurrentStatus))
            return BadRequest(new { message = "Đơn đã kết thúc." });

        var existingAttempts = await db.DeliveryAttempts.CountAsync(d => d.OrderId == orderId, cancellationToken);
        if (existingAttempts >= 3)
            return BadRequest(new { message = "Đơn đã đủ 3 lần giao thất bại." });

        var now = DateTime.UtcNow;
        var attemptNumber = (byte)(existingAttempts + 1);
        var reasonCode = request.FailureReasonCode?.Trim().ToUpperInvariant();
        var rawReason = request.FailureReason?.Trim() ?? string.Empty;
        string reason;
        if (!string.IsNullOrEmpty(reasonCode) && FailReasonLabels.TryGetValue(reasonCode, out var canonicalLabel))
        {
            if (reasonCode == "OTHER")
            {
                if (string.IsNullOrWhiteSpace(rawReason))
                    return BadRequest(new { message = "Vui lòng nhập lý do cụ thể." });
                reason = rawReason.StartsWith(canonicalLabel, StringComparison.OrdinalIgnoreCase)
                    ? rawReason
                    : $"{canonicalLabel}: {rawReason}";
            }
            else if (string.IsNullOrWhiteSpace(rawReason) ||
                     string.Equals(rawReason, canonicalLabel, StringComparison.OrdinalIgnoreCase))
            {
                reason = canonicalLabel;
            }
            else if (rawReason.StartsWith(canonicalLabel, StringComparison.OrdinalIgnoreCase))
            {
                reason = rawReason;
            }
            else
            {
                reason = $"{canonicalLabel} — {rawReason}";
            }
        }
        else
        {
            if (string.IsNullOrWhiteSpace(rawReason))
                return BadRequest(new { message = "Vui lòng chọn hoặc nhập lý do giao thất bại." });
            reason = rawReason;
        }
        if (reason.Length > 500)
            reason = reason[..500];
        var prev = order.CurrentStatus;
        var shouldReturn = attemptNumber >= 3;

        order.CurrentStatus = shouldReturn ? "RETURNING" : "DELIVERY_FAILED";
        order.UpdatedAtUtc = now;

        db.DeliveryAttempts.Add(new DeliveryAttempt
        {
            OrderId = orderId,
            ShipperId = shipper.Id,
            AttemptNumber = attemptNumber,
            Result = "FAILED",
            FailureReason = reason,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            AttemptedAtUtc = now
        });

        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = orderId,
            ChangedByUserId = shipper.UserId,
            PreviousStatus = prev,
            NewStatus = order.CurrentStatus,
            Note = shouldReturn
                ? $"Giao thất bại lần {attemptNumber}/3 ({reason}) — tự động chuyển hoàn hàng"
                : $"Giao thất bại lần {attemptNumber}/3: {reason}",
            CreatedAtUtc = now
        });

        if (shouldReturn)
        {
            assignment.AssignmentStatus = "COMPLETED";
            assignment.CompletedAtUtc = now;
            await FreeShipperIfIdleAsync(shipper, orderId, cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await realtime.NotifyOrderChangedAsync(
            orderId,
            shouldReturn ? "returning" : "delivery_failed",
            extraUserIds: [shipper.UserId],
            includeShippersTopic: shouldReturn);

        return Ok(new { order.CurrentStatus, AttemptNumber = attemptNumber, Returned = shouldReturn });
    }

    [HttpPost("orders/{orderId:long:min(1)}/confirm-return")]
    public async Task<ActionResult> ConfirmReturn(
        ulong orderId,
        ShipperDeliverRequest request,
        CancellationToken cancellationToken)
    {
        var shipper = await GetCurrentShipperAsync(cancellationToken);
        if (shipper is null) return NotFound();

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var assignment = await db.ShipperAssignments
            .Include(a => a.Order)
            .Where(a => a.OrderId == orderId &&
                        a.ShipperId == shipper.Id &&
                        (a.AssignmentStatus == "ASSIGNED" ||
                         a.AssignmentStatus == "ACCEPTED" ||
                         a.AssignmentStatus == "COMPLETED"))
            .OrderByDescending(a => a.AssignedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

        if (assignment is null)
            return NotFound(new { message = "Bạn không phụ trách đơn hoàn này." });

        var order = assignment.Order;
        if (order.CurrentStatus != "RETURNING")
            return BadRequest(new { message = "Chỉ có thể xác nhận hoàn hàng khi đơn đang ở trạng thái Đang hoàn hàng." });

        var now = DateTime.UtcNow;
        var prev = order.CurrentStatus;
        order.CurrentStatus = "RETURNED";
        order.UpdatedAtUtc = now;

        assignment.AssignmentStatus = "COMPLETED";
        assignment.AcceptedAtUtc ??= now;
        assignment.CompletedAtUtc ??= now;

        var gpsSuffix = request.Latitude.HasValue && request.Longitude.HasValue
            ? $" (GPS: {request.Latitude.Value:0.######}, {request.Longitude.Value:0.######})"
            : string.Empty;
        var noteText = string.IsNullOrWhiteSpace(request.Note)
            ? $"Đã hoàn trả hàng cho người gửi {order.SenderName} bởi {shipper.User.FullName} ({shipper.ShipperCode}){gpsSuffix}"
            : $"Đã hoàn trả hàng cho người gửi {order.SenderName}: {request.Note.Trim()}{gpsSuffix}";
        if (noteText.Length > 500)
            noteText = noteText[..500];

        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = orderId,
            ChangedByUserId = shipper.UserId,
            PreviousStatus = prev,
            NewStatus = "RETURNED",
            Location = order.SenderAddress,
            Note = noteText,
            CreatedAtUtc = now
        });

        await FreeShipperIfIdleAsync(shipper, orderId, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await realtime.NotifyOrderChangedAsync(
            orderId,
            "returned",
            extraUserIds: [shipper.UserId],
            includeShippersTopic: true);

        return Ok(new { order.CurrentStatus });
    }

    private async Task<ShipperProfile?> GetCurrentShipperAsync(CancellationToken cancellationToken)
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!ulong.TryParse(raw, out var userId)) return null;

        return await db.ShipperProfiles
            .Include(s => s.User)
            .SingleOrDefaultAsync(s => s.UserId == userId, cancellationToken);
    }

    private async Task<ShipperAssignment?> GetActiveAssignmentAsync(
        ulong orderId,
        ulong shipperId,
        CancellationToken cancellationToken) =>
        await db.ShipperAssignments
            .Include(a => a.Order)
            .Where(a => a.OrderId == orderId &&
                        a.ShipperId == shipperId &&
                        (a.AssignmentStatus == "ASSIGNED" || a.AssignmentStatus == "ACCEPTED"))
            .OrderByDescending(a => a.AssignedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

    private async Task FreeShipperIfIdleAsync(
        ShipperProfile shipper,
        ulong excludingOrderId,
        CancellationToken cancellationToken)
    {
        if (shipper.WorkingStatus != "BUSY") return;

        var hasOther = await db.ShipperAssignments.AnyAsync(
            a => a.ShipperId == shipper.Id &&
                 a.OrderId != excludingOrderId &&
                 (a.AssignmentStatus == "ASSIGNED" || a.AssignmentStatus == "ACCEPTED"),
            cancellationToken);

        if (!hasOther) shipper.WorkingStatus = "AVAILABLE";
    }

    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [HttpGet("activate/{token}")]
    public async Task<ActionResult> ValidateActivationToken(string token, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(token) || token.Length < 20)
            return BadRequest(new { message = "Mã QR không hợp lệ." });

        var tokenHash = HashToken(token.Trim());
        var now = DateTime.UtcNow;

        var record = await db.ShipperActivationTokens.AsNoTracking()
            .Include(t => t.Shipper)
                .ThenInclude(s => s.User)
            .SingleOrDefaultAsync(t => t.TokenHash == tokenHash, cancellationToken);

        if (record?.UsedAtUtc is not null)
        {
            return BadRequest(new
            {
                alreadyActivated = true,
                email = record.Shipper.User.Email,
                message = "Tài khoản này đã được kích hoạt rồi. Vui lòng đăng nhập!"
            });
        }

        var validationError = CheckTokenUsable(record, now);
        if (validationError is not null)
            return BadRequest(new { message = validationError });

        return Ok(new
        {
            record!.Shipper.ShipperCode,
            record.Shipper.User.FullName,
            record.Shipper.User.Email,
            record.ExpiresAtUtc
        });
    }

    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [HttpPost("activate")]
    public async Task<ActionResult> ActivateAccount(ActivateShipperRequest request, CancellationToken cancellationToken)
    {
        var tokenHash = HashToken(request.Token.Trim());
        var now = DateTime.UtcNow;

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var record = await db.ShipperActivationTokens
            .Include(t => t.Shipper)
                .ThenInclude(s => s.User)
            .SingleOrDefaultAsync(t => t.TokenHash == tokenHash, cancellationToken);

        if (record?.UsedAtUtc is not null)
        {
            return BadRequest(new
            {
                alreadyActivated = true,
                email = record.Shipper.User.Email,
                message = "Tài khoản này đã được kích hoạt rồi. Vui lòng đăng nhập!"
            });
        }

        var validationError = CheckTokenUsable(record, now);
        if (validationError is not null)
            return BadRequest(new { message = validationError });

        record!.Shipper.User.PasswordHash = passwordHasher.HashPassword(record.Shipper.User, request.NewPassword);
        record.Shipper.User.UpdatedAtUtc = now;
        record.UsedAtUtc = now;

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await realtime.NotifyShippersChangedAsync(record.Shipper.UserId, "activated");

        return Ok(new
        {
            message = "Kích hoạt tài khoản thành công! Mã QR đã tự vô hiệu hóa.",
            email = record.Shipper.User.Email
        });
    }

    private static string HashToken(string rawToken) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawToken))).ToLowerInvariant();

    private static string? CheckTokenUsable(ShipperActivationToken? record, DateTime now)
    {
        if (record is null)
            return "Mã QR không tồn tại hoặc không hợp lệ.";
        if (record.UsedAtUtc is not null)
            return "Mã QR này đã được sử dụng và đã hết hạn. Vui lòng xin quản lý cấp mã mới.";
        if (record.RevokedAtUtc is not null)
            return "Mã QR này đã bị hủy do quản lý đã cấp mã mới.";
        if (record.ExpiresAtUtc <= now)
            return "Mã QR này đã hết hạn 24 giờ. Vui lòng xin quản lý cấp mã mới.";
        if (!record.Shipper.User.IsActive)
            return "Tài khoản shipper đang bị khóa.";
        return null;
    }
}
