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
[Authorize(Roles = "ADMIN,DISPATCHER,WAREHOUSE_STAFF")]
[Route("api/warehouses")]
public class WarehousesController(AppDbContext db, RealtimeNotifier realtime) : ControllerBase
{
    private static readonly string[] AllowedTypes = ["POST_OFFICE", "ORIGIN_HUB", "TRANSIT_HUB", "DESTINATION_HUB"];
    private static readonly string[] TerminalStatuses = ["DELIVERED", "RETURNED", "CANCELLED"];

    [HttpGet]
    public async Task<ActionResult> GetAll(CancellationToken cancellationToken)
    {
        var todayUtc = DateTime.UtcNow.Date;

        var warehouses = await db.Warehouses.AsNoTracking()
            .OrderByDescending(w => w.IsActive)
            .ThenBy(w => w.Code)
            .Select(w => new
            {
                w.Id,
                w.Code,
                w.Name,
                w.WarehouseType,
                w.Province,
                w.District,
                w.Ward,
                w.AddressLine,
                w.Phone,
                w.IsActive,
                w.CreatedAtUtc,
                InStockCount = db.OrderRoutes.Count(r => r.WarehouseId == w.Id && r.RouteStatus == "ARRIVED"),
                InboundToday = db.OrderRoutes.Count(r => r.WarehouseId == w.Id && r.ArrivedAtUtc >= todayUtc),
                OutboundToday = db.OrderRoutes.Count(r => r.WarehouseId == w.Id && r.DepartedAtUtc >= todayUtc)
            })
            .ToListAsync(cancellationToken);

        return Ok(warehouses);
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<ActionResult> Create(CreateWarehouseRequest request, CancellationToken cancellationToken)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        var warehouseType = request.WarehouseType.Trim().ToUpperInvariant();

        if (!AllowedTypes.Contains(warehouseType))
            return BadRequest(new { message = "Loại kho chỉ hỗ trợ POST_OFFICE, ORIGIN_HUB, TRANSIT_HUB hoặc DESTINATION_HUB." });

        var exists = await db.Warehouses.AnyAsync(w => w.Code == code, cancellationToken);
        if (exists)
            return Conflict(new { message = $"Mã kho '{code}' đã tồn tại." });

        var warehouse = new Warehouse
        {
            Code = code,
            Name = request.Name.Trim(),
            WarehouseType = warehouseType,
            Province = request.Province.Trim(),
            District = request.District.Trim(),
            Ward = string.IsNullOrWhiteSpace(request.Ward) ? null : request.Ward.Trim(),
            AddressLine = request.AddressLine.Trim(),
            Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim(),
            IsActive = true,
            CreatedAtUtc = DateTime.UtcNow
        };

        db.Warehouses.Add(warehouse);
        await db.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            warehouse.Id,
            warehouse.Code,
            warehouse.Name,
            warehouse.WarehouseType,
            warehouse.Province,
            warehouse.District,
            warehouse.Ward,
            warehouse.AddressLine,
            warehouse.Phone,
            warehouse.IsActive,
            warehouse.CreatedAtUtc,
            InStockCount = 0,
            InboundToday = 0,
            OutboundToday = 0
        });
    }

    [HttpPost("{id:int:min(1)}/status")]
    [Authorize(Roles = "ADMIN")]
    public async Task<ActionResult> ToggleStatus(
        uint id,
        ToggleWarehouseStatusRequest request,
        CancellationToken cancellationToken)
    {
        var warehouse = await db.Warehouses.SingleOrDefaultAsync(w => w.Id == id, cancellationToken);
        if (warehouse is null)
            return NotFound(new { message = "Không tìm thấy kho / bưu cục." });

        warehouse.IsActive = request.IsActive;
        await db.SaveChangesAsync(cancellationToken);

        return Ok(new { warehouse.Id, warehouse.IsActive });
    }

    [HttpPost("scan")]
    public async Task<ActionResult> ScanOrder(WarehouseScanRequest request, CancellationToken cancellationToken)
    {
        var action = request.Action.Trim().ToUpperInvariant();
        if (action != "CHECK_IN" && action != "CHECK_OUT")
            return BadRequest(new { message = "Thao tác chỉ hỗ trợ CHECK_IN hoặc CHECK_OUT." });

        var tracking = request.TrackingNumber.Trim().ToUpperInvariant();
        var warehouse = await db.Warehouses.SingleOrDefaultAsync(w => w.Id == request.WarehouseId, cancellationToken);
        if (warehouse is null)
            return NotFound(new { message = "Không tìm thấy kho / bưu cục." });
        if (!warehouse.IsActive)
            return BadRequest(new { message = "Kho / bưu cục đang tạm ngừng hoạt động." });

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var order = await db.Orders
            .SingleOrDefaultAsync(o => o.TrackingNumber.ToUpper() == tracking, cancellationToken);
        if (order is null)
            return NotFound(new { message = $"Không tìm thấy đơn hàng với mã '{request.TrackingNumber.Trim()}'." });

        if (TerminalStatuses.Contains(order.CurrentStatus))
            return BadRequest(new { message = "Đơn đã kết thúc, không thể quét nhập/xuất kho." });

        var now = DateTime.UtcNow;
        var userId = ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : (ulong?)null;
        var locationText = $"{warehouse.Name} ({warehouse.Code})";
        var prevStatus = order.CurrentStatus;
        var customNote = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();

        if (action == "CHECK_IN")
        {
            var currentlyHere = await db.OrderRoutes.AnyAsync(
                r => r.OrderId == order.Id && r.WarehouseId == warehouse.Id && r.RouteStatus == "ARRIVED",
                cancellationToken);
            if (currentlyHere)
                return BadRequest(new { message = $"Đơn {order.TrackingNumber} đang nằm trong {warehouse.Code} rồi." });

            // Đảm bảo điểm trước đã rời kho trước khi nhập kho tiếp theo.
            var otherArrived = await db.OrderRoutes
                .Where(r => r.OrderId == order.Id && r.RouteStatus == "ARRIVED")
                .ToListAsync(cancellationToken);
            foreach (var r in otherArrived)
            {
                r.RouteStatus = "DEPARTED";
                r.DepartedAtUtc = now;
            }

            var maxSeq = await db.OrderRoutes
                .Where(r => r.OrderId == order.Id)
                .Select(r => (uint?)r.SequenceNumber)
                .MaxAsync(cancellationToken) ?? 0u;

            var nextSeq = maxSeq + 1u;
            var newStatus = warehouse.WarehouseType == "DESTINATION_HUB"
                ? "AT_DESTINATION_WAREHOUSE"
                : nextSeq == 1u
                    ? "AT_ORIGIN_WAREHOUSE"
                    : "IN_TRANSIT";

            db.OrderRoutes.Add(new OrderRoute
            {
                OrderId = order.Id,
                WarehouseId = warehouse.Id,
                SequenceNumber = nextSeq,
                RouteStatus = "ARRIVED",
                ArrivedAtUtc = now
            });

            if (nextSeq == 1u && order.OriginWarehouseId is null)
                order.OriginWarehouseId = warehouse.Id;
            if (warehouse.WarehouseType == "DESTINATION_HUB")
                order.DestinationWarehouseId = warehouse.Id;

            order.CurrentStatus = newStatus;
            order.UpdatedAtUtc = now;

            db.OrderStatusHistories.Add(new OrderStatusHistory
            {
                OrderId = order.Id,
                ChangedByUserId = userId,
                PreviousStatus = prevStatus,
                NewStatus = newStatus,
                Location = locationText,
                Note = customNote ?? $"Đã nhập {locationText} (chặng {nextSeq})",
                CreatedAtUtc = now
            });

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            await realtime.NotifyOrderChangedAsync(order.Id, "warehouse_check_in");

            return Ok(new
            {
                message = $"Đã nhập đơn {order.TrackingNumber} vào {warehouse.Code}.",
                order.TrackingNumber,
                order.CurrentStatus,
                sequenceNumber = nextSeq,
                routeStatus = "ARRIVED"
            });
        }
        else
        {
            var route = await db.OrderRoutes
                .Where(r => r.OrderId == order.Id && r.WarehouseId == warehouse.Id && r.RouteStatus == "ARRIVED")
                .OrderByDescending(r => r.SequenceNumber)
                .FirstOrDefaultAsync(cancellationToken);

            if (route is null)
                return BadRequest(new { message = $"Đơn {order.TrackingNumber} hiện chưa nhập vào {warehouse.Code}." });

            route.RouteStatus = "DEPARTED";
            route.DepartedAtUtc = now;

            order.CurrentStatus = "IN_TRANSIT";
            order.UpdatedAtUtc = now;

            db.OrderStatusHistories.Add(new OrderStatusHistory
            {
                OrderId = order.Id,
                ChangedByUserId = userId,
                PreviousStatus = prevStatus,
                NewStatus = "IN_TRANSIT",
                Location = locationText,
                Note = customNote ?? $"Đã xuất {locationText} để trung chuyển",
                CreatedAtUtc = now
            });

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            await realtime.NotifyOrderChangedAsync(order.Id, "warehouse_check_out");

            return Ok(new
            {
                message = $"Đã xuất đơn {order.TrackingNumber} rời khỏi {warehouse.Code}.",
                order.TrackingNumber,
                order.CurrentStatus,
                sequenceNumber = route.SequenceNumber,
                routeStatus = "DEPARTED"
            });
        }
    }
}
