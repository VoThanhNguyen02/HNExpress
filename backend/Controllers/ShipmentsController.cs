using HNExpress.Api.Contracts;
using HNExpress.Api.Data;
using HNExpress.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN,DISPATCHER,WAREHOUSE_STAFF")]
[Route("api/shipments")]
public class ShipmentsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<Shipment>>> GetAll(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        if (page < 1 || page > 1000000 || pageSize < 1 || pageSize > 100)
            return BadRequest(new { message = "page: 1â€“1000000; pageSize: 1â€“100." });
        return Ok(await db.Shipments.AsNoTracking()
            .OrderByDescending(x => x.CreatedAtUtc).ThenByDescending(x => x.Id)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(cancellationToken));
    }

    [HttpGet("{id:int:min(1)}")]
    public async Task<ActionResult<Shipment>> GetById(int id, CancellationToken cancellationToken)
    {
        var shipment = await db.Shipments.AsNoTracking()
            .SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
        return shipment is null ? NotFound() : Ok(shipment);
    }

    [HttpPost]
    public async Task<ActionResult<Shipment>> Create(CreateShipmentRequest request,
        CancellationToken cancellationToken)
    {
        var shipment = new Shipment
        {
            TrackingNumber = $"HNX-{Guid.NewGuid():N}",
            SenderName = request.SenderName.Trim(),
            SenderPhone = request.SenderPhone.Trim(),
            ReceiverName = request.ReceiverName.Trim(),
            ReceiverAddress = request.ReceiverAddress.Trim(),
            ReceiverProvinceCode = request.ReceiverProvinceCode.Trim(),
            ReceiverWardCode = request.ReceiverWardCode.Trim(),
            ShopOrderCode = request.ShopOrderCode.Trim(),
            Status = "CREATED",
            CreatedAtUtc = DateTime.UtcNow
        };
        db.Shipments.Add(shipment);
        await db.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = shipment.Id }, shipment);
    }
}
