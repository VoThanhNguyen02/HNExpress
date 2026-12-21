using System.Security.Claims;
using HNExpress.Api.Contracts;
using HNExpress.Api.Data;
using HNExpress.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/orders")]
public class OrdersController(AppDbContext db) : ControllerBase
{
    private static readonly string[] AllowedServices = ["STANDARD", "EXPRESS", "SAME_DAY"];

    [HttpGet]
    public async Task<ActionResult> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken cancellationToken = default)
    {
        if (page < 1 || page > 1000000 || pageSize < 1 || pageSize > 100)
            return BadRequest(new { message = "page: 1–1000000; pageSize: 1–100." });

        var userId = GetCurrentUserId();
        if (userId is null) return Unauthorized();

        var isStaff = IsStaff();
        var query = db.Orders.AsNoTracking();

        if (!isStaff)
        {
            query = query.Where(o => o.Customer.UserId == userId.Value);
        }

        var orders = await query
            .OrderByDescending(o => o.CreatedAtUtc)
            .ThenByDescending(o => o.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new
            {
                o.Id,
                o.TrackingNumber,
                o.ShopOrderCode,
                o.SenderName,
                o.SenderPhone,
                o.SenderAddress,
                o.ReceiverName,
                o.ReceiverPhone,
                o.ReceiverAddress,
                o.ReceiverProvinceCode,
                o.ReceiverWardCode,
                o.ServiceType,
                o.CurrentStatus,
                o.TotalWeight,
                o.ShippingFee,
                o.CodAmount,
                o.Note,
                o.CreatedAtUtc,
                ItemSummary = o.Items.Select(i => i.ItemName).FirstOrDefault() ?? "-"
            })
            .ToListAsync(cancellationToken);

        return Ok(orders);
    }

    [HttpGet("{id:long:min(1)}")]
    public async Task<ActionResult> GetById(ulong id, CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        if (userId is null) return Unauthorized();

        var order = await db.Orders.AsNoTracking()
            .Where(o => o.Id == id)
            .Select(o => new
            {
                o.Id,
                o.TrackingNumber,
                o.ShopOrderCode,
                CustomerUserId = o.Customer.UserId,
                o.SenderName,
                o.SenderPhone,
                o.SenderAddress,
                o.ReceiverName,
                o.ReceiverPhone,
                o.ReceiverAddress,
                o.ReceiverProvinceCode,
                o.ReceiverWardCode,
                o.ServiceType,
                o.CurrentStatus,
                o.TotalWeight,
                o.ShippingFee,
                o.CodAmount,
                o.Note,
                o.CreatedAtUtc,
                Items = o.Items.Select(i => new
                {
                    i.Id,
                    i.ItemName,
                    i.Quantity,
                    i.Weight,
                    i.DeclaredValue,
                    i.Description
                }),
                StatusHistory = o.StatusHistory
                    .OrderByDescending(h => h.CreatedAtUtc)
                    .Select(h => new
                    {
                        h.Id,
                        h.PreviousStatus,
                        h.NewStatus,
                        h.Location,
                        h.Note,
                        h.CreatedAtUtc
                    })
            })
            .SingleOrDefaultAsync(cancellationToken);

        if (order is null) return NotFound();
        if (!IsStaff() && order.CustomerUserId != userId.Value) return Forbid();

        return Ok(order);
    }

    [HttpPost]
    public async Task<ActionResult> Create(CreateOrderRequest request, CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        if (userId is null) return Unauthorized();

        var serviceType = request.ServiceType.Trim().ToUpperInvariant();
        if (!AllowedServices.Contains(serviceType))
            return BadRequest(new { message = "Loại dịch vụ chỉ hỗ trợ STANDARD, EXPRESS hoặc SAME_DAY." });

        var now = DateTime.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var customer = await db.CustomerProfiles
            .SingleOrDefaultAsync(c => c.UserId == userId.Value, cancellationToken);

        if (customer is null)
        {
            customer = new CustomerProfile
            {
                UserId = userId.Value,
                CustomerCode = $"CUS-{userId.Value:D6}",
                CreatedAtUtc = now
            };
            db.CustomerProfiles.Add(customer);
            await db.SaveChangesAsync(cancellationToken);
        }

        var order = new Order
        {
            TrackingNumber = $"HNX-{Guid.NewGuid():N}",
            ShopOrderCode = string.IsNullOrWhiteSpace(request.ShopOrderCode) ? null : request.ShopOrderCode.Trim(),
            CustomerId = customer.Id,
            SenderName = request.SenderName.Trim(),
            SenderPhone = request.SenderPhone.Trim(),
            SenderAddress = request.SenderAddress.Trim(),
            ReceiverName = request.ReceiverName.Trim(),
            ReceiverPhone = request.ReceiverPhone.Trim(),
            ReceiverAddress = request.ReceiverAddress.Trim(),
            ReceiverProvinceCode = request.ReceiverProvinceCode.Trim(),
            ReceiverWardCode = request.ReceiverWardCode.Trim(),
            ServiceType = serviceType,
            CurrentStatus = "CREATED",
            TotalWeight = request.TotalWeight,
            ShippingFee = request.ShippingFee,
            CodAmount = request.CodAmount,
            Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim(),
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };

        order.Items.Add(new OrderItem
        {
            ItemName = request.ItemName.Trim(),
            Quantity = request.Quantity,
            Weight = request.TotalWeight,
            DeclaredValue = request.DeclaredValue
        });

        order.StatusHistory.Add(new OrderStatusHistory
        {
            ChangedByUserId = userId.Value,
            PreviousStatus = null,
            NewStatus = "CREATED",
            Note = "Đơn hàng vừa được tạo",
            CreatedAtUtc = now
        });

        db.Orders.Add(order);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return CreatedAtAction(nameof(GetById), new { id = order.Id }, new
        {
            order.Id,
            order.TrackingNumber,
            order.ShopOrderCode,
            order.ReceiverName,
            order.ReceiverAddress,
            order.CurrentStatus,
            order.TotalWeight,
            order.ShippingFee,
            order.CodAmount,
            order.CreatedAtUtc,
            ItemSummary = request.ItemName.Trim()
        });
    }

    private ulong? GetCurrentUserId()
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return ulong.TryParse(raw, out var id) ? id : null;
    }

    private bool IsStaff() =>
        User.IsInRole("ADMIN") ||
        User.IsInRole("DISPATCHER") ||
        User.IsInRole("WAREHOUSE_STAFF");
}