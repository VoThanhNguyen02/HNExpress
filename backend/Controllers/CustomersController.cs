using HNExpress.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN,DISPATCHER,WAREHOUSE_STAFF")]
[Route("api/customers")]
public class CustomersController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult> GetAll(
        [FromQuery] string? keyword,
        CancellationToken cancellationToken)
    {
        var query = db.CustomerProfiles.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var kw = keyword.Trim().ToLowerInvariant();
            query = query.Where(c =>
                c.CustomerCode.ToLower().Contains(kw) ||
                c.User.FullName.ToLower().Contains(kw) ||
                c.User.Email.ToLower().Contains(kw) ||
                (c.CompanyName != null && c.CompanyName.ToLower().Contains(kw)) ||
                (c.User.Phone != null && c.User.Phone.Contains(kw)));
        }

        var customers = await query
            .OrderByDescending(c => c.CreatedAtUtc)
            .Select(c => new
            {
                c.Id,
                c.CustomerCode,
                c.CompanyName,
                c.DefaultAddress,
                c.CreatedAtUtc,
                c.User.FullName,
                c.User.Email,
                c.User.Phone,
                c.User.IsActive
            })
            .ToListAsync(cancellationToken);

        var customerIds = customers.Select(c => c.Id).ToList();

        var orderStats = await db.Orders.AsNoTracking()
            .Where(o => customerIds.Contains(o.CustomerId))
            .GroupBy(o => o.CustomerId)
            .Select(g => new
            {
                CustomerId = g.Key,
                OrderCount = g.Count(),
                TotalCod = g.Sum(o => o.CodAmount),
                TotalShippingFee = g.Sum(o => o.ShippingFee)
            })
            .ToDictionaryAsync(x => x.CustomerId, cancellationToken);

        var result = customers.Select(c =>
        {
            orderStats.TryGetValue(c.Id, out var stat);
            return new
            {
                c.Id,
                c.CustomerCode,
                c.CompanyName,
                c.DefaultAddress,
                c.CreatedAtUtc,
                c.FullName,
                c.Email,
                c.Phone,
                c.IsActive,
                OrderCount = stat?.OrderCount ?? 0,
                TotalCod = stat?.TotalCod ?? 0m,
                TotalShippingFee = stat?.TotalShippingFee ?? 0m
            };
        });

        return Ok(result);
    }
}