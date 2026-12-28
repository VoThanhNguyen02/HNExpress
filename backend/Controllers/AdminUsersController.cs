using System.Security.Claims;
using System.Text.RegularExpressions;
using HNExpress.Api.Contracts;
using HNExpress.Api.Data;
using HNExpress.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN")]
[Route("api/admin/users")]
public class AdminUsersController(AppDbContext db, IPasswordHasher<User> passwordHasher) : ControllerBase
{
    [HttpGet("roles")]
    public async Task<ActionResult> GetRoles(CancellationToken cancellationToken)
    {
        var roles = await db.Roles.AsNoTracking()
            .Where(r => r.IsActive)
            .OrderBy(r => r.Id)
            .Select(r => new { r.Id, r.Code, r.Name, r.Description })
            .ToListAsync(cancellationToken);

        return Ok(roles);
    }

    [HttpGet]
    public async Task<ActionResult> GetAll(
        [FromQuery] string? keyword,
        [FromQuery] string? role,
        CancellationToken cancellationToken)
    {
        var query = db.Users.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var kw = keyword.Trim().ToLowerInvariant();
            query = query.Where(u =>
                u.FullName.ToLower().Contains(kw) ||
                u.Email.ToLower().Contains(kw) ||
                (u.Phone != null && u.Phone.Contains(kw)));
        }

        if (!string.IsNullOrWhiteSpace(role))
        {
            var roleCode = role.Trim().ToUpperInvariant();
            var userIdsWithRole = db.UserRoles
                .Where(ur => ur.Role.Code == roleCode)
                .Select(ur => ur.UserId);
            query = query.Where(u => userIdsWithRole.Contains(u.Id));
        }

        var users = await query
            .OrderByDescending(u => u.CreatedAtUtc)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.Email,
                u.Phone,
                u.IsActive,
                u.LastLoginAtUtc,
                u.CreatedAtUtc
            })
            .ToListAsync(cancellationToken);

        var userIds = users.Select(u => u.Id).ToList();
        var userRoles = await db.UserRoles.AsNoTracking()
            .Where(ur => userIds.Contains(ur.UserId))
            .Select(ur => new { ur.UserId, ur.Role.Code })
            .ToListAsync(cancellationToken);

        var rolesByUser = userRoles
            .GroupBy(ur => ur.UserId)
            .ToDictionary(g => g.Key, g => g.Select(x => x.Code).OrderBy(c => c).ToList());

        var result = users.Select(u => new
        {
            u.Id,
            u.FullName,
            u.Email,
            u.Phone,
            u.IsActive,
            u.LastLoginAtUtc,
            u.CreatedAtUtc,
            Roles = rolesByUser.TryGetValue(u.Id, out var r) ? r : new List<string>()
        });

        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult> Create(CreateAdminUserRequest request, CancellationToken cancellationToken)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim();
        var roleCodes = request.RoleCodes
            .Select(c => c.Trim().ToUpperInvariant())
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .Distinct()
            .ToList();

        if (roleCodes.Count == 0)
            return BadRequest(new { message = "Vui lòng chọn ít nhất 1 vai trò." });

        if (phone is not null && !Regex.IsMatch(phone, @"^0\d{9}$"))
            return BadRequest(new { message = "Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0." });

        if (await db.Users.AnyAsync(u => u.Email == email, cancellationToken))
            return Conflict(new { message = "Email này đã được sử dụng." });

        if (phone is not null && await db.Users.AnyAsync(u => u.Phone == phone, cancellationToken))
            return Conflict(new { message = "Số điện thoại này đã được sử dụng." });

        var roles = await db.Roles
            .Where(r => r.IsActive && roleCodes.Contains(r.Code))
            .ToListAsync(cancellationToken);

        if (roles.Count != roleCodes.Count)
            return BadRequest(new { message = "Có vai trò không hợp lệ hoặc đã bị vô hiệu hóa." });

        var now = DateTime.UtcNow;
        ulong? currentUserId = ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : null;

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            Phone = phone,
            IsActive = true,
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };
        user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
        db.Users.Add(user);
        await db.SaveChangesAsync(cancellationToken);

        foreach (var r in roles)
        {
            db.UserRoles.Add(new UserRole
            {
                UserId = user.Id,
                RoleId = r.Id,
                AssignedByUserId = currentUserId,
                AssignedAtUtc = now
            });
        }

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return StatusCode(201, new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Phone,
            user.IsActive,
            Roles = roles.Select(r => r.Code).OrderBy(c => c).ToList()
        });
    }

    [HttpPut("{id}/roles")]
    public async Task<ActionResult> UpdateRoles(
        ulong id,
        UpdateUserRolesRequest request,
        CancellationToken cancellationToken)
    {
        var roleCodes = request.RoleCodes
            .Select(c => c.Trim().ToUpperInvariant())
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .Distinct()
            .ToList();

        if (roleCodes.Count == 0)
            return BadRequest(new { message = "Mỗi tài khoản phải có ít nhất 1 vai trò." });

        var user = await db.Users.SingleOrDefaultAsync(u => u.Id == id, cancellationToken);
        if (user is null)
            return NotFound(new { message = "Không tìm thấy tài khoản." });

        ulong? currentUserId = ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : null;
        if (currentUserId == id && !roleCodes.Contains("ADMIN"))
            return BadRequest(new { message = "Không thể tự gỡ quyền ADMIN của chính mình." });

        var roles = await db.Roles
            .Where(r => r.IsActive && roleCodes.Contains(r.Code))
            .ToListAsync(cancellationToken);

        if (roles.Count != roleCodes.Count)
            return BadRequest(new { message = "Có vai trò không hợp lệ hoặc đã bị vô hiệu hóa." });

        var now = DateTime.UtcNow;
        var existingRoles = await db.UserRoles
            .Where(ur => ur.UserId == id)
            .ToListAsync(cancellationToken);

        db.UserRoles.RemoveRange(existingRoles);
        foreach (var r in roles)
        {
            db.UserRoles.Add(new UserRole
            {
                UserId = id,
                RoleId = r.Id,
                AssignedByUserId = currentUserId,
                AssignedAtUtc = now
            });
        }

        user.UpdatedAtUtc = now;
        await db.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            user.Id,
            Roles = roles.Select(r => r.Code).OrderBy(c => c).ToList()
        });
    }

    [HttpPost("{id}/status")]
    public async Task<ActionResult> ToggleStatus(
        ulong id,
        ToggleUserStatusRequest request,
        CancellationToken cancellationToken)
    {
        var user = await db.Users.SingleOrDefaultAsync(u => u.Id == id, cancellationToken);
        if (user is null)
            return NotFound(new { message = "Không tìm thấy tài khoản." });

        ulong? currentUserId = ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : null;
        if (currentUserId == id && !request.IsActive)
            return BadRequest(new { message = "Không thể tự khóa tài khoản của chính mình." });

        user.IsActive = request.IsActive;
        user.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        return Ok(new { user.Id, user.IsActive });
    }
}