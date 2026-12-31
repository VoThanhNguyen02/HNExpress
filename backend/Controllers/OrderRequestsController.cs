using System.Security.Claims;
using HNExpress.Api.Contracts;
using HNExpress.Api.Data;
using HNExpress.Api.Models;
using HNExpress.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/requests")]
public class OrderRequestsController(AppDbContext db, RealtimeNotifier realtime) : ControllerBase
{
    private static readonly string[] AllowedTypes =
    [
        "EXPEDITE",
        "CHANGE_PHONE",
        "CHANGE_ADDRESS",
        "RETURN_REQUEST",
        "CLAIM"
    ];

    private static readonly string[] AllowedStatuses =
    [
        "OPEN",
        "IN_PROGRESS",
        "RESOLVED",
        "REJECTED"
    ];

    [HttpGet]
    public async Task<ActionResult> GetAll(
        [FromQuery] string? status = null,
        CancellationToken cancellationToken = default)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var isStaff = IsStaff();

        var query = db.OrderRequests.AsNoTracking();
        if (!isStaff)
        {
            query = query.Where(r => r.CreatedByUserId == userId);
        }

        if (!string.IsNullOrWhiteSpace(status) && status != "all")
        {
            var s = status.Trim().ToUpperInvariant();
            query = query.Where(r => r.Status == s);
        }

        var rows = await query
            .OrderByDescending(r => r.CreatedAtUtc)
            .Take(200)
            .Select(r => new
            {
                r.Id,
                r.OrderId,
                r.TrackingNumber,
                r.RequestType,
                r.Title,
                r.Description,
                r.Status,
                r.StaffReply,
                CreatedByName = r.CreatedByUser.FullName,
                HandledByName = r.HandledByUser != null ? r.HandledByUser.FullName : null,
                r.CreatedAtUtc,
                r.UpdatedAtUtc
            })
            .ToListAsync(cancellationToken);

        return Ok(rows);
    }

    [HttpPost]
    public async Task<ActionResult> Create(CreateOrderRequestTicket request, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var isStaff = IsStaff();

        var reqType = request.RequestType.Trim().ToUpperInvariant();
        if (!AllowedTypes.Contains(reqType))
            return BadRequest(new { message = "Loại yêu cầu không hợp lệ." });

        var tracking = request.TrackingNumber.Trim().ToUpperInvariant();
        var orderQuery = db.Orders.AsNoTracking().Include(o => o.Customer)
            .Where(o => o.TrackingNumber.ToUpper() == tracking);
        if (!isStaff)
        {
            orderQuery = orderQuery.Where(o => o.Customer.UserId == userId);
        }

        var order = await orderQuery.FirstOrDefaultAsync(cancellationToken);
        if (order is null)
            return NotFound(new { message = "Không tìm thấy vận đơn này trong tài khoản của bạn." });

        var now = DateTime.UtcNow;
        var ticket = new OrderRequest
        {
            OrderId = order.Id,
            TrackingNumber = order.TrackingNumber,
            CreatedByUserId = userId,
            RequestType = reqType,
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Status = "OPEN",
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };
        db.OrderRequests.Add(ticket);
        await db.SaveChangesAsync(cancellationToken);

        await realtime.NotifyRequestsChangedAsync([userId, order.Customer.UserId], "created");

        return Ok(new { ticket.Id, ticket.TrackingNumber, ticket.Status });
    }

    [HttpPost("{id:long:min(1)}/handle")]
    [Authorize(Roles = "ADMIN,DISPATCHER,WAREHOUSE_STAFF")]
    public async Task<ActionResult> Handle(
        ulong id,
        UpdateOrderRequestStatus request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();

        var status = request.Status.Trim().ToUpperInvariant();
        if (!AllowedStatuses.Contains(status))
            return BadRequest(new { message = "Trạng thái không hợp lệ." });

        var ticket = await db.OrderRequests.SingleOrDefaultAsync(r => r.Id == id, cancellationToken);
        if (ticket is null) return NotFound(new { message = "Không tìm thấy yêu cầu." });

        ticket.Status = status;
        ticket.StaffReply = string.IsNullOrWhiteSpace(request.StaffReply) ? ticket.StaffReply : request.StaffReply.Trim();
        ticket.HandledByUserId = userId;
        ticket.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        await realtime.NotifyRequestsChangedAsync([ticket.CreatedByUserId], "handled");

        return Ok(new { ticket.Id, ticket.Status, ticket.StaffReply });
    }

    private bool TryGetUserId(out ulong userId) =>
        ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);

    private bool IsStaff() =>
        User.IsInRole("ADMIN") ||
        User.IsInRole("DISPATCHER") ||
        User.IsInRole("WAREHOUSE_STAFF");
}
