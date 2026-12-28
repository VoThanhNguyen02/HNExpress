using HNExpress.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[AllowAnonymous]
[EnableRateLimiting("auth")]
[Route("api/tracking")]
public class TrackingController(AppDbContext db) : ControllerBase
{
    [HttpGet("{trackingNumber}")]
    public async Task<ActionResult> Track(string trackingNumber, CancellationToken cancellationToken)
    {
        var code = trackingNumber?.Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(code) || code.Length < 4 || code.Length > 40)
            return BadRequest(new { message = "Mã vận đơn không hợp lệ." });

        var order = await db.Orders.AsNoTracking()
            .Where(o => o.TrackingNumber.ToUpper() == code)
            .Select(o => new
            {
                o.Id,
                o.TrackingNumber,
                o.ServiceType,
                o.CurrentStatus,
                o.TotalWeight,
                o.SenderName,
                o.SenderPhone,
                o.ReceiverName,
                o.ReceiverPhone,
                o.ReceiverAddress,
                o.CreatedAtUtc,
                o.UpdatedAtUtc,
                ItemSummary = o.Items.Select(i => i.ItemName).FirstOrDefault() ?? "-",
                Timeline = o.StatusHistory
                    .OrderByDescending(h => h.CreatedAtUtc)
                    .Select(h => new
                    {
                        h.Id,
                        h.NewStatus,
                        h.Location,
                        h.Note,
                        h.CreatedAtUtc
                    })
                    .ToList()
            })
            .SingleOrDefaultAsync(cancellationToken);

        if (order is null)
            return NotFound(new { message = $"Không tìm thấy vận đơn với mã '{code}'." });

        var attemptCount = await db.DeliveryAttempts.CountAsync(
            d => d.OrderId == order.Id,
            cancellationToken
        );

        var latestAssignment = await db.ShipperAssignments.AsNoTracking()
            .Where(a => a.OrderId == order.Id &&
                        a.AssignmentStatus != "CANCELLED" &&
                        a.AssignmentStatus != "REJECTED")
            .OrderByDescending(a => a.AssignedAtUtc)
            .Select(a => new
            {
                a.Shipper.ShipperCode,
                a.Shipper.User.FullName,
                a.Shipper.User.Phone,
                a.Shipper.VehicleType,
                a.AssignmentStatus
            })
            .FirstOrDefaultAsync(cancellationToken);

        var routes = await db.OrderRoutes.AsNoTracking()
            .Where(r => r.OrderId == order.Id)
            .OrderBy(r => r.SequenceNumber)
            .Select(r => new
            {
                r.SequenceNumber,
                WarehouseCode = r.Warehouse.Code,
                WarehouseName = r.Warehouse.Name,
                r.RouteStatus,
                r.ArrivedAtUtc,
                r.DepartedAtUtc
            })
            .ToListAsync(cancellationToken);

        return Ok(new
        {
            order.TrackingNumber,
            order.ServiceType,
            order.CurrentStatus,
            order.TotalWeight,
            order.ItemSummary,
            order.SenderName,
            SenderPhone = MaskPhone(order.SenderPhone),
            order.ReceiverName,
            ReceiverPhone = MaskPhone(order.ReceiverPhone),
            ReceiverAddress = MaskAddress(order.ReceiverAddress),
            order.CreatedAtUtc,
            order.UpdatedAtUtc,
            AttemptCount = attemptCount,
            AssignedShipper = latestAssignment is null ? null : new
            {
                latestAssignment.ShipperCode,
                latestAssignment.FullName,
                Phone = MaskPhone(latestAssignment.Phone),
                latestAssignment.VehicleType,
                latestAssignment.AssignmentStatus
            },
            Routes = routes,
            order.Timeline
        });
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
