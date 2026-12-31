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
[Route("api/products")]
public class ProductsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult> GetAll(
        [FromQuery] string? q = null,
        CancellationToken cancellationToken = default)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var isStaff = IsStaff();

        var query = db.Products.AsNoTracking().Where(p => p.IsActive);
        if (!isStaff)
        {
            query = query.Where(p => p.UserId == userId);
        }

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLowerInvariant();
            query = query.Where(p =>
                p.SkuCode.ToLower().Contains(term) ||
                p.Name.ToLower().Contains(term));
        }

        var items = await query
            .OrderByDescending(p => p.UpdatedAtUtc)
            .Take(200)
            .Select(p => new
            {
                p.Id,
                p.UserId,
                OwnerName = p.User.FullName,
                p.SkuCode,
                p.Name,
                p.WeightKg,
                p.LengthCm,
                p.WidthCm,
                p.HeightCm,
                p.DeclaredValue,
                p.DefaultCod,
                p.Note,
                p.UpdatedAtUtc
            })
            .ToListAsync(cancellationToken);

        return Ok(items);
    }

    [HttpPost]
    public async Task<ActionResult> Create(SaveProductRequest request, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var sku = request.SkuCode.Trim().ToUpperInvariant();

        var exists = await db.Products.AnyAsync(
            p => p.UserId == userId && p.SkuCode == sku && p.IsActive,
            cancellationToken);
        if (exists)
            return Conflict(new { message = $"Mã SKU '{sku}' đã tồn tại." });

        var inactive = await db.Products.SingleOrDefaultAsync(
            p => p.UserId == userId && p.SkuCode == sku && !p.IsActive,
            cancellationToken);

        var now = DateTime.UtcNow;
        if (inactive is not null)
        {
            inactive.Name = request.Name.Trim();
            inactive.WeightKg = request.WeightKg;
            inactive.LengthCm = request.LengthCm;
            inactive.WidthCm = request.WidthCm;
            inactive.HeightCm = request.HeightCm;
            inactive.DeclaredValue = request.DeclaredValue;
            inactive.DefaultCod = request.DefaultCod;
            inactive.Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();
            inactive.IsActive = true;
            inactive.UpdatedAtUtc = now;
            await db.SaveChangesAsync(cancellationToken);
            return Ok(new { inactive.Id, inactive.SkuCode, inactive.Name });
        }

        var product = new Product
        {
            UserId = userId,
            SkuCode = sku,
            Name = request.Name.Trim(),
            WeightKg = request.WeightKg,
            LengthCm = request.LengthCm,
            WidthCm = request.WidthCm,
            HeightCm = request.HeightCm,
            DeclaredValue = request.DeclaredValue,
            DefaultCod = request.DefaultCod,
            Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim(),
            IsActive = true,
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };
        db.Products.Add(product);
        await db.SaveChangesAsync(cancellationToken);

        return Ok(new { product.Id, product.SkuCode, product.Name });
    }

    [HttpPut("{id:long:min(1)}")]
    public async Task<ActionResult> Update(ulong id, SaveProductRequest request, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var product = await db.Products.SingleOrDefaultAsync(p => p.Id == id && p.IsActive, cancellationToken);
        if (product is null) return NotFound(new { message = "Không tìm thấy sản phẩm." });
        if (!IsStaff() && product.UserId != userId) return Forbid();

        var sku = request.SkuCode.Trim().ToUpperInvariant();
        if (sku != product.SkuCode)
        {
            var conflict = await db.Products.AnyAsync(
                p => p.UserId == product.UserId && p.SkuCode == sku && p.Id != id,
                cancellationToken);
            if (conflict)
                return Conflict(new { message = $"Mã SKU '{sku}' đã tồn tại." });
        }

        product.SkuCode = sku;
        product.Name = request.Name.Trim();
        product.WeightKg = request.WeightKg;
        product.LengthCm = request.LengthCm;
        product.WidthCm = request.WidthCm;
        product.HeightCm = request.HeightCm;
        product.DeclaredValue = request.DeclaredValue;
        product.DefaultCod = request.DefaultCod;
        product.Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();
        product.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return Ok(new { product.Id, product.SkuCode, product.Name });
    }

    [HttpDelete("{id:long:min(1)}")]
    public async Task<ActionResult> Delete(ulong id, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var product = await db.Products.SingleOrDefaultAsync(p => p.Id == id && p.IsActive, cancellationToken);
        if (product is null) return NotFound(new { message = "Không tìm thấy sản phẩm." });
        if (!IsStaff() && product.UserId != userId) return Forbid();

        product.IsActive = false;
        product.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return Ok(new { message = "Đã xóa sản phẩm." });
    }

    private bool TryGetUserId(out ulong userId) =>
        ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);

    private bool IsStaff() =>
        User.IsInRole("ADMIN") ||
        User.IsInRole("DISPATCHER") ||
        User.IsInRole("WAREHOUSE_STAFF");
}
