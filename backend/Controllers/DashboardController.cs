using System.Security.Claims;
using HNExpress.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/dashboard")]
public class DashboardController(AppDbContext db) : ControllerBase
{
    private static readonly TimeSpan VietnamOffset = TimeSpan.FromHours(7);
    private static readonly string[] PickedStatuses =
    [
        "PICKED_UP",
        "AT_ORIGIN_WAREHOUSE",
        "IN_TRANSIT",
        "AT_DESTINATION_WAREHOUSE",
        "OUT_FOR_DELIVERY",
        "DELIVERED"
    ];
    private static readonly string[] ActualReturnStatuses = ["RETURNING", "RETURNED"];
    private static readonly string[] IssueStatuses = ["DELIVERY_FAILED", "RETURNING"];
    private static readonly string[] FailedOrReturnedStatuses = ["DELIVERY_FAILED", "RETURNING", "RETURNED"];
    private static readonly string[] UnreconciledCodTypes = ["COLLECTED_FROM_RECEIVER", "HANDED_TO_COMPANY"];

    [HttpGet("summary")]
    public async Task<ActionResult> GetSummary(
        [FromQuery] int days = 7,
        CancellationToken cancellationToken = default)
    {
        if (!ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        days = Math.Clamp(days, 1, 90);

        var isStaff = User.IsInRole("ADMIN") ||
                      User.IsInRole("DISPATCHER") ||
                      User.IsInRole("WAREHOUSE_STAFF");
        var isShipper = User.IsInRole("SHIPPER");

        var ordersQuery = db.Orders.AsNoTracking();

        if (!isStaff)
        {
            if (isShipper)
            {
                var assignedOrderIds = db.ShipperAssignments
                    .Where(a => a.Shipper.UserId == userId)
                    .Select(a => a.OrderId);
                ordersQuery = ordersQuery.Where(o => assignedOrderIds.Contains(o.Id));
            }
            else
            {
                ordersQuery = ordersQuery.Where(o => o.Customer.UserId == userId);
            }
        }

        var scopedOrderIds = ordersQuery.Select(o => o.Id);

        // Toàn bộ lịch sử trạng thái (dùng cho Header notification & backward compatibility)
        var statusCounts = await ordersQuery
            .GroupBy(o => o.CurrentStatus)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int CountOf(params string[] statuses) =>
            statusCounts.Where(s => statuses.Contains(s.Status)).Sum(s => s.Count);

        var totalOrders = statusCounts.Sum(s => s.Count);
        var created = CountOf("CREATED");
        var waitingPickup = CountOf("WAITING_PICKUP", "PICKED_UP");
        var inWarehouse = CountOf("AT_ORIGIN_WAREHOUSE", "AT_DESTINATION_WAREHOUSE");
        var inTransit = CountOf("IN_TRANSIT");
        var outForDelivery = CountOf("OUT_FOR_DELIVERY");
        var delivered = CountOf("DELIVERED");
        var failedOrReturned = CountOf(FailedOrReturnedStatuses);
        var returnedAll = CountOf(ActualReturnStatuses);
        var cancelled = CountOf("CANCELLED");

        var totals = await ordersQuery
            .GroupBy(_ => 1)
            .Select(g => new
            {
                ShippingFee = g.Sum(o => o.ShippingFee),
                Cod = g.Sum(o => o.CodAmount)
            })
            .FirstOrDefaultAsync(cancellationToken);

        var nowVn = DateTime.UtcNow.Add(VietnamOffset).Date;
        var trendStartVn = nowVn.AddDays(-(days - 1));
        var trendStartUtc = trendStartVn.Subtract(VietnamOffset);
        var chartStart12 = nowVn.AddDays(-11);
        var startChartVn = chartStart12 < trendStartVn ? chartStart12 : trendStartVn;
        var startChartUtc = startChartVn.Subtract(VietnamOffset);

        // Lấy danh sách đơn để tính KPI & xu hướng theo mốc sự kiện thực tế
        var allScopedOrders = await ordersQuery
            .Select(o => new
            {
                o.Id,
                o.CreatedAtUtc,
                o.UpdatedAtUtc,
                o.CurrentStatus,
                o.CodAmount,
                o.ShippingFee
            })
            .ToListAsync(cancellationToken);

        var statusEvents = await db.OrderStatusHistories.AsNoTracking()
            .Where(h => scopedOrderIds.Contains(h.OrderId) &&
                        (h.NewStatus == "PICKED_UP" || h.NewStatus == "DELIVERED"))
            .Select(h => new { h.OrderId, h.NewStatus, h.CreatedAtUtc })
            .ToListAsync(cancellationToken);

        var pickedDateByOrder = statusEvents
            .Where(h => h.NewStatus == "PICKED_UP")
            .GroupBy(h => h.OrderId)
            .ToDictionary(g => g.Key, g => g.Min(x => x.CreatedAtUtc).Add(VietnamOffset).Date);

        var deliveredDateByOrder = statusEvents
            .Where(h => h.NewStatus == "DELIVERED")
            .GroupBy(h => h.OrderId)
            .ToDictionary(g => g.Key, g => g.Max(x => x.CreatedAtUtc).Add(VietnamOffset).Date);

        var createdByDate = allScopedOrders
            .Where(o => o.CreatedAtUtc >= startChartUtc)
            .GroupBy(o => o.CreatedAtUtc.Add(VietnamOffset).Date)
            .ToDictionary(g => g.Key, g => g.ToList());

        var pickedEvents = allScopedOrders
            .Select(o =>
            {
                if (pickedDateByOrder.TryGetValue(o.Id, out var d))
                    return (Order: o, Date: (DateTime?)d);
                if (PickedStatuses.Contains(o.CurrentStatus))
                    return (Order: o, Date: (DateTime?)o.CreatedAtUtc.Add(VietnamOffset).Date);
                return (Order: o, Date: (DateTime?)null);
            })
            .Where(x => x.Date.HasValue)
            .Select(x => (x.Order, Date: x.Date!.Value))
            .ToList();

        var deliveredEvents = allScopedOrders
            .Where(o => o.CurrentStatus == "DELIVERED")
            .Select(o =>
            {
                var d = deliveredDateByOrder.TryGetValue(o.Id, out var histDate)
                    ? histDate
                    : o.UpdatedAtUtc.Add(VietnamOffset).Date;
                return (Order: o, Date: d);
            })
            .ToList();

        var pickedByDate = pickedEvents
            .Where(x => x.Date >= startChartVn)
            .GroupBy(x => x.Date)
            .ToDictionary(g => g.Key, g => g.Select(x => x.Order).ToList());

        var deliveredByDate = deliveredEvents
            .Where(x => x.Date >= startChartVn)
            .GroupBy(x => x.Date)
            .ToDictionary(g => g.Key, g => g.Select(x => x.Order).ToList());

        // Biểu đồ cũ 12 ngày (backward compatible)
        var chart = Enumerable.Range(0, 12)
            .Select(i =>
            {
                var date = chartStart12.AddDays(i);
                var count = createdByDate.TryGetValue(date, out var list) ? list.Count : 0;
                return new
                {
                    Date = date.ToString("yyyy-MM-dd"),
                    Label = date.ToString("dd/MM"),
                    Count = count
                };
            })
            .ToList();

        // Biểu đồ xu hướng 3 đường theo mốc sự kiện thực tế
        var trend = Enumerable.Range(0, days)
            .Select(i =>
            {
                var date = trendStartVn.AddDays(i);
                var cList = createdByDate.TryGetValue(date, out var c) ? c : [];
                var pList = pickedByDate.TryGetValue(date, out var p) ? p : [];
                var dList = deliveredByDate.TryGetValue(date, out var d) ? d : [];

                return new
                {
                    Date = date.ToString("yyyy-MM-dd"),
                    Label = date.ToString("dd/MM"),
                    CreatedCount = cList.Count,
                    CreatedCod = cList.Sum(o => o.CodAmount),
                    PickedCount = pList.Count,
                    PickedCod = pList.Sum(o => o.CodAmount),
                    DeliveredCount = dList.Count,
                    DeliveredCod = dList.Sum(o => o.CodAmount)
                };
            })
            .ToList();

        // KPI theo đúng khoảng days đang chọn
        var periodOrders = allScopedOrders
            .Where(o => o.CreatedAtUtc.Add(VietnamOffset).Date >= trendStartVn)
            .ToList();
        var periodPicked = pickedEvents
            .Where(x => x.Date >= trendStartVn)
            .Select(x => x.Order)
            .ToList();
        var periodDelivered = deliveredEvents
            .Where(x => x.Date >= trendStartVn)
            .Select(x => x.Order)
            .ToList();

        var deliveryFeePeriod = periodOrders
            .Where(o => o.CurrentStatus != "CANCELLED" && !ActualReturnStatuses.Contains(o.CurrentStatus))
            .Sum(o => o.ShippingFee);
        var returnFeePeriod = periodOrders
            .Where(o => ActualReturnStatuses.Contains(o.CurrentStatus))
            .Sum(o => o.ShippingFee);

        var kpis = new
        {
            Created = new { Count = periodOrders.Count, Cod = periodOrders.Sum(o => o.CodAmount) },
            PickedUp = new { Count = periodPicked.Count, Cod = periodPicked.Sum(o => o.CodAmount) },
            Delivered = new { Count = periodDelivered.Count, Cod = periodDelivered.Sum(o => o.CodAmount) },
            ShippingFee = new
            {
                DeliveryFee = deliveryFeePeriod,
                ReturnFee = returnFeePeriod,
                Total = deliveryFeePeriod + returnFeePeriod
            }
        };

        var todayOrders = chart[^1].Count;
        var yesterdayOrders = chart[^2].Count;

        // Phân bổ trạng thái theo đúng khoảng days đang chọn
        var periodTotalOrders = periodOrders.Count;
        int PeriodCountOf(params string[] statuses) =>
            periodOrders.Count(o => statuses.Contains(o.CurrentStatus));
        int PeriodPercent(int count) =>
            periodTotalOrders == 0 ? 0 : (int)Math.Round(count * 100.0 / periodTotalOrders);

        var pDelivered = PeriodCountOf("DELIVERED");
        var pOutForDelivery = PeriodCountOf("OUT_FOR_DELIVERY");
        var pWarehouseTransit = PeriodCountOf("AT_ORIGIN_WAREHOUSE", "AT_DESTINATION_WAREHOUSE", "IN_TRANSIT");
        var pWaiting = PeriodCountOf("CREATED", "WAITING_PICKUP", "PICKED_UP");
        var pFailedReturned = PeriodCountOf(FailedOrReturnedStatuses);
        var pCancelled = PeriodCountOf("CANCELLED");

        var statusDistribution = new[]
        {
            new { Label = "Đã giao", Count = pDelivered, Value = PeriodPercent(pDelivered), Color = "#16a34a" },
            new { Label = "Đang giao", Count = pOutForDelivery, Value = PeriodPercent(pOutForDelivery), Color = "#0891b2" },
            new { Label = "Trong kho / VC", Count = pWarehouseTransit, Value = PeriodPercent(pWarehouseTransit), Color = "#4f46e5" },
            new { Label = "Chờ lấy / Mới", Count = pWaiting, Value = PeriodPercent(pWaiting), Color = "#f59e0b" },
            new { Label = "Thất bại / Hoàn", Count = pFailedReturned, Value = PeriodPercent(pFailedReturned), Color = "#dc2626" },
            new { Label = "Đã hủy", Count = pCancelled, Value = PeriodPercent(pCancelled), Color = "#94a3b8" },
        };

        var recentOrders = await ordersQuery
            .OrderByDescending(o => o.CreatedAtUtc)
            .Take(6)
            .Select(o => new
            {
                o.Id,
                o.TrackingNumber,
                o.ReceiverName,
                o.ReceiverAddress,
                o.CodAmount,
                o.CurrentStatus,
                o.CreatedAtUtc
            })
            .ToListAsync(cancellationToken);

        var topShippers = isStaff
            ? await db.ShipperAssignments.AsNoTracking()
                .Where(a => a.AssignmentStatus == "COMPLETED")
                .GroupBy(a => new { a.ShipperId, a.Shipper.User.FullName })
                .Select(g => new
                {
                    g.Key.FullName,
                    CompletedCount = g.Count()
                })
                .OrderByDescending(x => x.CompletedCount)
                .Take(5)
                .ToListAsync(cancellationToken)
            : [];

        // Đơn kiện vấn đề: CHỈ tính các đơn đang thực sự gặp sự cố (DELIVERY_FAILED / RETURNING)
        // Mỗi đơn chỉ thuộc đúng 1 nhóm dựa trên lần giao thất bại GẦN NHẤT
        var activeProblemOrders = allScopedOrders
            .Where(o => IssueStatuses.Contains(o.CurrentStatus))
            .ToList();
        var returningCount = activeProblemOrders.Count(o => o.CurrentStatus == "RETURNING");
        var failedActiveOrderIds = activeProblemOrders
            .Where(o => o.CurrentStatus == "DELIVERY_FAILED")
            .Select(o => o.Id)
            .ToList();

        var failedAttemptsForActive = failedActiveOrderIds.Count == 0
            ? []
            : await db.DeliveryAttempts.AsNoTracking()
                .Where(d => d.Result == "FAILED" && failedActiveOrderIds.Contains(d.OrderId))
                .Select(d => new { d.OrderId, d.AttemptNumber, d.AttemptedAtUtc, d.FailureReason })
                .ToListAsync(cancellationToken);

        var latestReasonByOrder = failedAttemptsForActive
            .GroupBy(d => d.OrderId)
            .ToDictionary(
                g => g.Key,
                g => g.OrderByDescending(x => x.AttemptNumber)
                      .ThenByDescending(x => x.AttemptedAtUtc)
                      .First()
                      .FailureReason ?? string.Empty);

        var failedCountByOrder = failedAttemptsForActive
            .GroupBy(d => d.OrderId)
            .ToDictionary(g => g.Key, g => g.Count());

        int noAnswerCount = 0, rescheduledCount = 0, wrongAddressCount = 0, refusedCount = 0, otherReasonCount = 0;
        foreach (var orderId in failedActiveOrderIds)
        {
            var reason = latestReasonByOrder.TryGetValue(orderId, out var r) ? r : string.Empty;
            if (reason.Contains("không nghe máy", StringComparison.OrdinalIgnoreCase) ||
                reason.Contains("không bắt máy", StringComparison.OrdinalIgnoreCase) ||
                reason.Contains("thuê bao", StringComparison.OrdinalIgnoreCase))
            {
                noAnswerCount++;
            }
            else if (reason.Contains("hẹn giao", StringComparison.OrdinalIgnoreCase) ||
                     reason.Contains("hẹn lại", StringComparison.OrdinalIgnoreCase))
            {
                rescheduledCount++;
            }
            else if (reason.Contains("sai địa chỉ", StringComparison.OrdinalIgnoreCase) ||
                     reason.Contains("không tìm thấy", StringComparison.OrdinalIgnoreCase))
            {
                wrongAddressCount++;
            }
            else if (reason.Contains("từ chối", StringComparison.OrdinalIgnoreCase))
            {
                refusedCount++;
            }
            else
            {
                otherReasonCount++;
            }
        }

        var totalIssueOrders = activeProblemOrders.Count;
        int IssuePct(int count) => totalIssueOrders == 0 ? 0 : (int)Math.Round(count * 100.0 / totalIssueOrders);

        var issues = new[]
        {
            new { Key = "returning", Icon = "↩", Label = "Đang chuyển hoàn", Count = returningCount, Percent = IssuePct(returningCount), Color = "#dc2626", TargetTab = "RETURNING" },
            new { Key = "no_answer", Icon = "📵", Label = "Khách không nghe máy", Count = noAnswerCount, Percent = IssuePct(noAnswerCount), Color = "#f59e0b", TargetTab = "DELIVERY_FAILED" },
            new { Key = "rescheduled", Icon = "🕒", Label = "Khách hẹn giao lại sau", Count = rescheduledCount, Percent = IssuePct(rescheduledCount), Color = "#2563eb", TargetTab = "DELIVERY_FAILED" },
            new { Key = "wrong_address", Icon = "📍", Label = "Sai địa chỉ / khó tìm", Count = wrongAddressCount, Percent = IssuePct(wrongAddressCount), Color = "#7c3aed", TargetTab = "DELIVERY_FAILED" },
            new { Key = "refused", Icon = "✕", Label = "Khách từ chối nhận", Count = refusedCount, Percent = IssuePct(refusedCount), Color = "#0f766e", TargetTab = "DELIVERY_FAILED" },
            new { Key = "other", Icon = "…", Label = "Lý do khác", Count = otherReasonCount, Percent = IssuePct(otherReasonCount), Color = "#64748b", TargetTab = "DELIVERY_FAILED" },
        };

        // Cảnh báo SLA vận hành thật
        var overdueCutoff = DateTime.UtcNow.AddHours(-24);
        var overdueUnassigned = allScopedOrders.Count(
            o => o.CurrentStatus == "CREATED" && o.CreatedAtUtc <= overdueCutoff);

        var nearReturnOrders = failedActiveOrderIds.Count(
            id => failedCountByOrder.TryGetValue(id, out var cnt) && cnt == 2);

        // COD chưa đối soát thực sự từ bảng cod_transactions (giống CodController)
        var unreconciledCodRows = await db.CodTransactions.AsNoTracking()
            .Where(t => scopedOrderIds.Contains(t.OrderId) &&
                        UnreconciledCodTypes.Contains(t.TransactionType) &&
                        t.Status == "CONFIRMED" &&
                        t.ReconciledAtUtc == null)
            .Select(t => new { t.OrderId, t.Amount })
            .ToListAsync(cancellationToken);

        var pendingCodOrderCount = unreconciledCodRows.Select(x => x.OrderId).Distinct().Count();
        var pendingCodAmount = unreconciledCodRows.Sum(x => x.Amount);

        var availableShippers = isStaff
            ? await db.ShipperProfiles.CountAsync(s => s.WorkingStatus == "AVAILABLE", cancellationToken)
            : 0;

        var successRateDenominator = delivered + returnedAll;
        var successRate = successRateDenominator == 0
            ? 0
            : (int)Math.Round(delivered * 100.0 / successRateDenominator);

        var slaAlerts = new[]
        {
            new
            {
                Key = "overdue",
                Icon = "⏰",
                Label = "Đơn mới > 24h chưa phân shipper",
                Value = $"{overdueUnassigned} ĐH",
                Tone = overdueUnassigned > 0 ? "danger" : "ok",
                Page = "dispatch",
                TargetTab = ""
            },
            new
            {
                Key = "near_return",
                Icon = "⚠",
                Label = "Đơn giao lỗi 2/3 lần (sắp hoàn)",
                Value = $"{nearReturnOrders} ĐH",
                Tone = nearReturnOrders > 0 ? "warn" : "ok",
                Page = "orders",
                TargetTab = "DELIVERY_FAILED"
            },
            new
            {
                Key = "cod_pending",
                Icon = "₫",
                Label = "COD chưa đối soát xong",
                Value = pendingCodOrderCount > 0
                    ? $"{pendingCodOrderCount} ĐH · {pendingCodAmount:N0} ₫"
                    : "0 ĐH",
                Tone = pendingCodOrderCount > 0 ? "info" : "ok",
                Page = isStaff ? "cod" : "orders",
                TargetTab = "DELIVERED"
            },
            new
            {
                Key = "shippers_ready",
                Icon = "🛵",
                Label = isStaff ? "Shipper sẵn sàng nhận đơn" : "Tỷ lệ giao thành công",
                Value = isStaff ? $"{availableShippers} người" : $"{successRate}%",
                Tone = "ok",
                Page = isStaff ? "shippers" : "orders",
                TargetTab = "DELIVERED"
            },
        };

        // Top mặt hàng & Top khu vực theo đúng khoảng days đang chọn
        var periodOrderIds = periodOrders.Select(o => o.Id).ToList();

        var topItems = periodOrderIds.Count == 0
            ? []
            : await db.OrderItems.AsNoTracking()
                .Where(i => periodOrderIds.Contains(i.OrderId))
                .GroupBy(i => i.ItemName)
                .Select(g => new
                {
                    Name = g.Key,
                    OrderCount = g.Select(x => x.OrderId).Distinct().Count(),
                    TotalQty = g.Sum(x => x.Quantity)
                })
                .OrderByDescending(x => x.OrderCount)
                .ThenByDescending(x => x.TotalQty)
                .Take(5)
                .ToListAsync(cancellationToken);

        var topRegions = periodOrderIds.Count == 0
            ? []
            : await ordersQuery
                .Where(o => periodOrderIds.Contains(o.Id) &&
                            o.ReceiverProvinceCode != null &&
                            o.ReceiverProvinceCode != "")
                .GroupBy(o => o.ReceiverProvinceCode)
                .Select(g => new
                {
                    Region = g.Key,
                    OrderCount = g.Count(),
                    ReturnCount = g.Count(o => ActualReturnStatuses.Contains(o.CurrentStatus))
                })
                .OrderByDescending(x => x.OrderCount)
                .Take(5)
                .ToListAsync(cancellationToken);

        var openRequests = isStaff
            ? await db.OrderRequests.CountAsync(r => r.Status == "OPEN", cancellationToken)
            : await db.OrderRequests.CountAsync(
                r => r.CreatedByUserId == userId && (r.Status == "OPEN" || r.Status == "IN_PROGRESS"),
                cancellationToken);

        return Ok(new
        {
            PeriodDays = days,
            PeriodTotalOrders = periodTotalOrders,
            TotalOrders = totalOrders,
            TotalIssueOrders = totalIssueOrders,
            OpenRequests = openRequests,
            TodayOrders = todayOrders,
            YesterdayOrders = yesterdayOrders,
            Created = created,
            WaitingPickup = waitingPickup,
            InWarehouse = inWarehouse,
            InTransit = inTransit,
            OutForDelivery = outForDelivery,
            Delivered = delivered,
            FailedOrReturned = failedOrReturned,
            Cancelled = cancelled,
            TotalShippingFee = totals?.ShippingFee ?? 0m,
            TotalCod = totals?.Cod ?? 0m,
            Kpis = kpis,
            Trend = trend,
            Chart = chart,
            StatusDistribution = statusDistribution,
            RecentOrders = recentOrders,
            TopShippers = topShippers,
            Issues = issues,
            SlaAlerts = slaAlerts,
            TopItems = topItems,
            TopRegions = topRegions
        });
    }
}
