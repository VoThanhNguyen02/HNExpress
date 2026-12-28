using System.Security.Claims;
using HNExpress.Api.Contracts;
using HNExpress.Api.Data;
using HNExpress.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/profile")]
public class ProfileController(AppDbContext db, IPasswordHasher<User> passwordHasher) : ControllerBase
{
    private const int MaxAvatarLength = 700_000;
    private static readonly string[] AllowedAvatarPrefixes =
    [
        "data:image/jpeg;base64,",
        "data:image/png;base64,",
        "data:image/webp;base64,"
    ];

    [HttpGet]
    public async Task<ActionResult> GetMe(CancellationToken cancellationToken)
    {
        if (!ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        var user = await db.Users.AsNoTracking()
            .SingleOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null) return NotFound(new { message = "Không tìm thấy tài khoản." });

        var customer = await db.CustomerProfiles.AsNoTracking()
            .SingleOrDefaultAsync(c => c.UserId == userId, cancellationToken);

        var roles = await db.UserRoles.AsNoTracking()
            .Where(ur => ur.UserId == userId && ur.Role.IsActive)
            .Select(ur => ur.Role.Code)
            .ToListAsync(cancellationToken);

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Phone,
            user.AvatarUrl,
            Roles = roles,
            CompanyName = customer?.CompanyName,
            DefaultAddress = customer?.DefaultAddress,
            NeedsPhone = string.IsNullOrWhiteSpace(user.Phone)
        });
    }

    [HttpPut]
    public async Task<ActionResult> UpdateMe(UpdateProfileRequest request, CancellationToken cancellationToken)
    {
        if (!ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        var phone = request.Phone.Trim();
        var user = await db.Users.SingleOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null) return NotFound(new { message = "Không tìm thấy tài khoản." });

        var phoneTaken = await db.Users.AnyAsync(
            u => u.Phone == phone && u.Id != userId,
            cancellationToken);
        if (phoneTaken)
            return Conflict(new { message = "Số điện thoại này đã được tài khoản khác sử dụng." });

        var now = DateTime.UtcNow;
        user.FullName = request.FullName.Trim();
        user.Phone = phone;
        user.UpdatedAtUtc = now;

        var customer = await db.CustomerProfiles
            .SingleOrDefaultAsync(c => c.UserId == userId, cancellationToken);

        var companyName = string.IsNullOrWhiteSpace(request.CompanyName) ? null : request.CompanyName.Trim();
        var defaultAddress = string.IsNullOrWhiteSpace(request.DefaultAddress) ? null : request.DefaultAddress.Trim();

        if (customer is null && (companyName is not null || defaultAddress is not null))
        {
            db.CustomerProfiles.Add(new CustomerProfile
            {
                UserId = userId,
                CustomerCode = $"CUS-{userId:D6}",
                CompanyName = companyName,
                DefaultAddress = defaultAddress,
                CreatedAtUtc = now
            });
        }
        else if (customer is not null)
        {
            customer.CompanyName = companyName;
            customer.DefaultAddress = defaultAddress;
        }

        await db.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Phone,
            user.AvatarUrl,
            CompanyName = companyName,
            DefaultAddress = defaultAddress,
            NeedsPhone = false
        });
    }

    [HttpPut("avatar")]
    public async Task<ActionResult> UpdateAvatar(UpdateAvatarRequest request, CancellationToken cancellationToken)
    {
        if (!ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        var user = await db.Users.SingleOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null) return NotFound(new { message = "Không tìm thấy tài khoản." });

        var avatarUrl = string.IsNullOrWhiteSpace(request.AvatarUrl) ? null : request.AvatarUrl.Trim();
        if (avatarUrl is not null)
        {
            if (avatarUrl.Length > MaxAvatarLength)
                return BadRequest(new { message = "Ảnh đại diện quá lớn (tối đa khoảng 500 KB sau khi nén)." });

            if (!AllowedAvatarPrefixes.Any(p => avatarUrl.StartsWith(p, StringComparison.OrdinalIgnoreCase)))
                return BadRequest(new { message = "Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP." });
        }

        user.AvatarUrl = avatarUrl;
        user.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        return Ok(new { user.AvatarUrl });
    }

    [HttpPost("change-password")]
    public async Task<ActionResult> ChangePassword(ChangePasswordRequest request, CancellationToken cancellationToken)
    {
        if (!ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        var user = await db.Users.SingleOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null) return NotFound(new { message = "Không tìm thấy tài khoản." });

        var verify = passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.CurrentPassword);
        if (verify == PasswordVerificationResult.Failed)
            return BadRequest(new { message = "Mật khẩu hiện tại không đúng." });

        user.PasswordHash = passwordHasher.HashPassword(user, request.NewPassword);
        user.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        return Ok(new { message = "Đã đổi mật khẩu thành công." });
    }
}
