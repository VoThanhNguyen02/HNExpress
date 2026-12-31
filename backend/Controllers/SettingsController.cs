using HNExpress.Api.Contracts;
using HNExpress.Api.Data;
using HNExpress.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Route("api/settings")]
public class SettingsController(AppDbContext db) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet("pricing")]
    public async Task<ActionResult> GetPricing(CancellationToken cancellationToken)
    {
        var rates = await db.ShippingRateSettings.AsNoTracking()
            .OrderBy(r => r.BaseFee)
            .ToListAsync(cancellationToken);

        return Ok(rates);
    }

    [Authorize(Roles = "ADMIN")]
    [HttpPut("pricing")]
    public async Task<ActionResult> UpdatePricing(
        List<UpdateShippingRateItem> items,
        CancellationToken cancellationToken)
    {
        if (items is null || items.Count == 0)
            return BadRequest(new { message = "Danh sách bảng giá trống." });

        var now = DateTime.UtcNow;
        foreach (var item in items)
        {
            var code = item.ServiceType.Trim().ToUpperInvariant();
            if (code is not ("STANDARD" or "EXPRESS" or "SAME_DAY"))
                continue;

            var existing = await db.ShippingRateSettings
                .SingleOrDefaultAsync(r => r.ServiceType == code, cancellationToken);

            if (existing is null)
            {
                db.ShippingRateSettings.Add(new ShippingRateSetting
                {
                    ServiceType = code,
                    DisplayName = item.DisplayName.Trim(),
                    BaseFee = item.BaseFee,
                    StepFee = item.StepFee,
                    InsuranceThreshold = item.InsuranceThreshold,
                    InsuranceRate = item.InsuranceRate,
                    UpdatedAtUtc = now
                });
            }
            else
            {
                existing.DisplayName = item.DisplayName.Trim();
                existing.BaseFee = item.BaseFee;
                existing.StepFee = item.StepFee;
                existing.InsuranceThreshold = item.InsuranceThreshold;
                existing.InsuranceRate = item.InsuranceRate;
                existing.UpdatedAtUtc = now;
            }
        }

        await db.SaveChangesAsync(cancellationToken);
        return Ok(new { message = "Đã cập nhật bảng giá vận chuyển." });
    }
}
