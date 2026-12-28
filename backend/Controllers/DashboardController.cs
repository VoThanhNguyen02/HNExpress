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

    [HttpGet("summary")]
    public async Task<ActionResult> GetSummary(CancellationToken cancellationToken)
    {
        if (!ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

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
        var failedOrReturned = CountOf("DELIVERY_FAILED", "RETURNING", "RETURNED");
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
        var startDateVn = nowVn.AddDays(-11);
        var startUtc = startDateVn.Subtract(VietnamOffset);

        var recentTimestamps = await ordersQuery
            .Where(o => o.CreatedAtUtc >= startUtc)
            .Select(o => o.CreatedAtUtc)
            .ToListAsync(cancellationToken);

        var countsByDate = recentTimestamps
            .GroupBy(dt => dt.Add(VietnamOffset).Date)
            .ToDictionary(g => g.Key, g => g.Count());

        var chart = Enumerable.Range(0, 12)
            .Select(i =>
            {
                var date = startDateVn.AddDays(i);
                return new
                {
                    Date = date.ToString("yyyy-MM-dd"),
                    Label = date.ToString("dd/MM"),
                    Count = countsByDate.TryGetValue(date, out var c) ? c : 0
                };
            })
            .ToList();

        var todayOrders = chart[^1].Count;
        var yesterdayOrders = chart[^2].Count;

        int Percent(int count) =>
            totalOrders == 0 ? 0 : (int)Math.Round(count * 100.0 / totalOrders);

        var statusDistribution = new[]
        {
            new { Label = "Đã giao", Count = delivered, Value = Percent(delivered), Color = "#16a34a" },
            new { Label = "Đang giao", Count = outForDelivery, Value = Percent(outForDelivery), Color = "#0891b2" },
            new { Label = "Trong kho / VC", Count = inWarehouse + inTransit, Value = Percent(inWarehouse + inTransit), Color = "#4f46e5" },
            new { Label = "Chờ lấy / Mới", Count = created + waitingPickup, Value = Percent(created + waitingPickup), Color = "#f59e0b" },
            new { Label = "Thất bại / Hoàn", Count = failedOrReturned, Value = Percent(failedOrReturned), Color = "#dc2626" },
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

        return Ok(new
        {
            TotalOrders = totalOrders,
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
            Chart = chart,
            StatusDistribution = statusDistribution,
            RecentOrders = recentOrders,
            TopShippers = topShippers
        });
    }
}