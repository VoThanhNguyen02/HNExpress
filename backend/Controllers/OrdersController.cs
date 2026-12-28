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
[Route("api/orders")]
public class OrdersController(AppDbContext db, RealtimeNotifier realtime) : ControllerBase
{
    private static readonly string[] AllowedServices = ["STANDARD", "EXPRESS", "SAME_DAY"];
    private static readonly string[] AllowedStatuses =
[
    "CREATED", "WAITING_PICKUP", "PICKED_UP", "AT_ORIGIN_WAREHOUSE",
        "IN_TRANSIT", "AT_DESTINATION_WAREHOUSE", "OUT_FOR_DELIVERY",
        "DELIVERED", "DELIVERY_FAILED", "RETURNING", "RETURNED", "CANCELLED"
];

    private static readonly string[] TerminalStatuses = ["DELIVERED", "RETURNED", "CANCELLED"];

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

        var isStaff = IsStaff();
        var latestAssignment = await db.ShipperAssignments.AsNoTracking()
            .Where(a => a.OrderId == id && a.AssignmentStatus != "CANCELLED" && a.AssignmentStatus != "REJECTED")
            .OrderByDescending(a => a.AssignedAtUtc)
            .Select(a => new
            {
                a.ShipperId,
                a.Shipper.ShipperCode,
                a.Shipper.User.FullName,
                a.Shipper.User.Phone,
                a.Shipper.VehicleType,
                a.AssignmentStatus,
                a.AssignedAtUtc
            })
            .FirstOrDefaultAsync(cancellationToken);

        var assignedShipper = latestAssignment is null ? null : new
        {
            latestAssignment.ShipperId,
            latestAssignment.ShipperCode,
            latestAssignment.FullName,
            Phone = isStaff ? latestAssignment.Phone : MaskPhone(latestAssignment.Phone),
            latestAssignment.VehicleType,
            latestAssignment.AssignmentStatus,
            latestAssignment.AssignedAtUtc
        };

        var routes = await db.OrderRoutes.AsNoTracking()
            .Where(r => r.OrderId == id)
            .OrderBy(r => r.SequenceNumber)
            .Select(r => new
            {
                r.Id,
                r.SequenceNumber,
                r.RouteStatus,
                r.ArrivedAtUtc,
                r.DepartedAtUtc,
                WarehouseCode = r.Warehouse.Code,
                WarehouseName = r.Warehouse.Name,
                WarehouseType = r.Warehouse.WarehouseType
            })
            .ToListAsync(cancellationToken);

        var deliveryAttempts = await db.DeliveryAttempts.AsNoTracking()
            .Where(d => d.OrderId == id)
            .OrderByDescending(d => d.AttemptNumber)
            .Select(d => new
            {
                d.Id,
                d.AttemptNumber,
                d.Result,
                d.FailureReason,
                d.ProofImageUrl,
                d.SignatureUrl,
                d.Latitude,
                d.Longitude,
                d.AttemptedAtUtc,
                ShipperCode = d.Shipper.ShipperCode,
                ShipperName = d.Shipper.User.FullName
            })
            .ToListAsync(cancellationToken);

        return Ok(new { order, assignedShipper, routes, deliveryAttempts });

    }


    [HttpPost]
    public async Task<ActionResult> Create(CreateOrderRequest request, CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        if (userId is null) return Unauthorized();
        var hasPhone = await db.Users.AsNoTracking()
        .Where(u => u.Id == userId.Value)
        .Select(u => u.Phone)
        .SingleOrDefaultAsync(cancellationToken);
        if (string.IsNullOrWhiteSpace(hasPhone))
            return BadRequest(new
            {
                message = "Vui lòng cập nhật số điện thoại trong Hồ sơ cá nhân trước khi tạo đơn hàng."
            });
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
            TrackingNumber = $"HNX{now:yyMMdd}{Guid.NewGuid():N}"[..15].ToUpperInvariant(),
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
        await realtime.NotifyOrderChangedAsync(order.Id, "created");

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
    [HttpPost("{id:long:min(1)}/status")]
    [Authorize(Roles = "ADMIN,DISPATCHER,WAREHOUSE_STAFF")]
    public async Task<ActionResult> UpdateStatus(
        ulong id,
        UpdateOrderStatusRequest request,
        CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        if (userId is null) return Unauthorized();

        var newStatus = request.NewStatus.Trim().ToUpperInvariant();
        if (!AllowedStatuses.Contains(newStatus))
            return BadRequest(new { message = "Trạng thái không hợp lệ." });

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var order = await db.Orders.SingleOrDefaultAsync(o => o.Id == id, cancellationToken);
        if (order is null) return NotFound();

        if (TerminalStatuses.Contains(order.CurrentStatus))
            return BadRequest(new { message = "Đơn đã kết thúc, không thể đổi trạng thái." });

        if (order.CurrentStatus == newStatus)
            return BadRequest(new { message = "Đơn hàng đang ở trạng thái này rồi." });

        var now = DateTime.UtcNow;
        var previousStatus = order.CurrentStatus;
        order.CurrentStatus = newStatus;
        order.UpdatedAtUtc = now;

        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = order.Id,
            ChangedByUserId = userId.Value,
            PreviousStatus = previousStatus,
            NewStatus = newStatus,
            Location = string.IsNullOrWhiteSpace(request.Location) ? null : request.Location.Trim(),
            Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim(),
            CreatedAtUtc = now
        });
        var affectedShipperUserIds = new List<ulong>();
        if (TerminalStatuses.Contains(newStatus))
        {
            var active = await db.ShipperAssignments
                .Include(a => a.Shipper)
                .Where(a => a.OrderId == id && (a.AssignmentStatus == "ASSIGNED" || a.AssignmentStatus == "ACCEPTED"))
                .ToListAsync(cancellationToken);

            affectedShipperUserIds = active.Select(a => a.Shipper.UserId).Distinct().ToList();

            foreach (var assignment in active)
            {
                assignment.AssignmentStatus = newStatus == "CANCELLED" ? "CANCELLED" : "COMPLETED";
                assignment.CompletedAtUtc = now;

                var hasOtherActive = await db.ShipperAssignments.AnyAsync(
                    a => a.ShipperId == assignment.ShipperId &&
                         a.OrderId != id &&
                         (a.AssignmentStatus == "ASSIGNED" || a.AssignmentStatus == "ACCEPTED"),
                    cancellationToken);

                if (!hasOtherActive)
                {
                    var shipperProfile = await db.ShipperProfiles
                        .SingleOrDefaultAsync(s => s.Id == assignment.ShipperId, cancellationToken);
                    if (shipperProfile is not null && shipperProfile.WorkingStatus == "BUSY")
                        shipperProfile.WorkingStatus = "AVAILABLE";
                }
            }
        }

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await realtime.NotifyOrderChangedAsync(
            order.Id,
            newStatus == "CANCELLED" ? "order_cancelled" : "status_changed",
            extraUserIds: affectedShipperUserIds,
            includeShippersTopic: TerminalStatuses.Contains(newStatus));

        return Ok(new { order.Id, order.CurrentStatus, order.UpdatedAtUtc });
    }

    [HttpPost("{id:long:min(1)}/assign-shipper")]
    [Authorize(Roles = "ADMIN,DISPATCHER")]
    public async Task<ActionResult> AssignShipper(
        ulong id,
        AssignShipperRequest request,
        CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        if (userId is null) return Unauthorized();

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var order = await db.Orders.SingleOrDefaultAsync(o => o.Id == id, cancellationToken);
        if (order is null) return NotFound(new { message = "Không tìm thấy đơn hàng." });

        if (TerminalStatuses.Contains(order.CurrentStatus))
            return BadRequest(new { message = "Đơn đã kết thúc, không thể phân công shipper." });

        var shipper = await db.ShipperProfiles
            .Include(s => s.User)
            .SingleOrDefaultAsync(s => s.Id == request.ShipperId, cancellationToken);
        if (shipper is null) return NotFound(new { message = "Không tìm thấy shipper." });

        var now = DateTime.UtcNow;
        var activeAssignments = await db.ShipperAssignments
            .Where(a => a.OrderId == id && (a.AssignmentStatus == "ASSIGNED" || a.AssignmentStatus == "ACCEPTED"))
            .ToListAsync(cancellationToken);

        var oldShipperIds = activeAssignments
            .Select(a => a.ShipperId)
            .Where(sid => sid != shipper.Id)
            .Distinct()
            .ToList();

        var oldShipperUserIds = oldShipperIds.Count == 0
            ? []
            : await db.ShipperProfiles.AsNoTracking()
                .Where(s => oldShipperIds.Contains(s.Id))
                .Select(s => s.UserId)
                .ToListAsync(cancellationToken);

        foreach (var item in activeAssignments)
        {
            item.AssignmentStatus = "CANCELLED";
            item.CompletedAtUtc = now;
        }

        foreach (var oldShipperId in oldShipperIds)
        {
            var hasOtherActive = await db.ShipperAssignments.AnyAsync(
                a => a.ShipperId == oldShipperId &&
                     a.OrderId != order.Id &&
                     (a.AssignmentStatus == "ASSIGNED" || a.AssignmentStatus == "ACCEPTED"),
                cancellationToken);
            if (!hasOtherActive)
            {
                var oldShipper = await db.ShipperProfiles
                    .SingleOrDefaultAsync(s => s.Id == oldShipperId, cancellationToken);
                if (oldShipper is not null && oldShipper.WorkingStatus == "BUSY")
                {
                    oldShipper.WorkingStatus = "AVAILABLE";
                }
            }
        }

        db.ShipperAssignments.Add(new ShipperAssignment
        {
            OrderId = order.Id,
            ShipperId = shipper.Id,
            AssignedByUserId = userId.Value,
            AssignmentStatus = "ASSIGNED",
            AssignedAtUtc = now
        });

        var previousStatus = order.CurrentStatus;
        if (order.CurrentStatus == "CREATED")
        {
            order.CurrentStatus = "WAITING_PICKUP";
            order.UpdatedAtUtc = now;
        }

        if (shipper.WorkingStatus == "AVAILABLE")
        {
            shipper.WorkingStatus = "BUSY";
        }

        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = order.Id,
            ChangedByUserId = userId.Value,
            PreviousStatus = previousStatus,
            NewStatus = order.CurrentStatus,
            Note = $"Phân công shipper: {shipper.User.FullName} ({shipper.ShipperCode})",
            CreatedAtUtc = now
        });

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await realtime.NotifyOrderChangedAsync(
            order.Id,
            "assigned",
            extraUserIds: oldShipperUserIds.Append(shipper.UserId),
            includeShippersTopic: true);

        return Ok(new
        {
            shipper.Id,
            shipper.ShipperCode,
            shipper.User.FullName,
            AssignmentStatus = "ASSIGNED",
            AssignedAtUtc = now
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

    private static string? MaskPhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone) || phone.Length < 7) return phone;
        return $"{phone[..3]}****{phone[^3..]}";
    }
}