using HNExpress.Api.Data;
using HNExpress.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ShipmentsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Shipment>>> GetAll() =>
        await db.Shipments.OrderByDescending(x => x.CreatedAtUtc).ToListAsync();

    [HttpPost]
    public async Task<ActionResult<Shipment>> Create(Shipment shipment)
    {
        shipment.Id = 0;
        shipment.CreatedAtUtc = DateTime.UtcNow;
        db.Shipments.Add(shipment);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetAll), new { id = shipment.Id }, shipment);
    }
}

