using HNExpress.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN,DISPATCHER,WAREHOUSE_STAFF")]
[Route("api/shippers")]
public class ShippersController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult> GetAll(CancellationToken cancellationToken)
    {
        var shippers = await db.ShipperProfiles.AsNoTracking()
            .OrderBy(s => s.ShipperCode)
            .Select(s => new
            {
                s.Id,
                s.ShipperCode,
                s.User.FullName,
                s.User.Phone,
                s.VehicleType,
                s.LicensePlate,
                s.WorkingStatus
            })
            .ToListAsync(cancellationToken);

        return Ok(shippers);
    }
}