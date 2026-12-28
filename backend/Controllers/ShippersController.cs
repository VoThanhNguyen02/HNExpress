using HNExpress.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using HNExpress.Api.Contracts;
using HNExpress.Api.Models;
using HNExpress.Api.Services;
using Microsoft.AspNetCore.Identity;
using System.Security.Cryptography;
using System.Text;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN,DISPATCHER,WAREHOUSE_STAFF")]
[Route("api/shippers")]
public class ShippersController(
    AppDbContext db,
    IPasswordHasher<User> passwordHasher,
    RealtimeNotifier realtime) : ControllerBase
{
    private static readonly string[] AllowedStatuses = ["OFFLINE", "AVAILABLE", "BUSY", "SUSPENDED"];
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
                s.User.Email,
                s.User.Phone,
                s.VehicleType,
                s.LicensePlate,
                s.WorkingStatus,
                HasActivated = db.ShipperActivationTokens.Any(t => t.ShipperId == s.Id && t.UsedAtUtc != null),
                ActiveOrders = db.ShipperAssignments.Count(a => a.ShipperId == s.Id && (a.AssignmentStatus == "ASSIGNED" || a.AssignmentStatus == "ACCEPTED")),
                CompletedOrders = db.ShipperAssignments.Count(a => a.ShipperId == s.Id && a.AssignmentStatus == "COMPLETED")
            })

            .ToListAsync(cancellationToken);

        return Ok(shippers);

    }
    [HttpPost]
    [Authorize(Roles = "ADMIN,DISPATCHER")]
    public async Task<ActionResult> Create(CreateShipperRequest request, CancellationToken cancellationToken)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var phone = request.Phone.Trim();
        var workingStatus = request.WorkingStatus.Trim().ToUpperInvariant();

        if (!AllowedStatuses.Contains(workingStatus))
            return BadRequest(new { message = "Trạng thái chỉ hỗ trợ OFFLINE, AVAILABLE, BUSY hoặc SUSPENDED." });

        var emailExists = await db.Users.AnyAsync(u => u.Email == email, cancellationToken);
        if (emailExists)
            return Conflict(new { message = "Email này đã được sử dụng." });

        var phoneExists = await db.Users.AnyAsync(u => u.Phone == phone, cancellationToken);
        if (phoneExists)
            return Conflict(new { message = "Số điện thoại này đã được sử dụng." });

        var shipperRole = await db.Roles
            .SingleOrDefaultAsync(r => r.Code == "SHIPPER" && r.IsActive, cancellationToken);
        if (shipperRole is null)
            return StatusCode(503, new { message = "Chưa cấu hình vai trò SHIPPER." });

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

        db.UserRoles.Add(new UserRole
        {
            UserId = user.Id,
            RoleId = shipperRole.Id,
            AssignedByUserId = currentUserId,
            AssignedAtUtc = now
        });

        var shipper = new ShipperProfile
        {
            UserId = user.Id,
            ShipperCode = $"SHP{user.Id:D3}",
            VehicleType = string.IsNullOrWhiteSpace(request.VehicleType) ? null : request.VehicleType.Trim(),
            LicensePlate = string.IsNullOrWhiteSpace(request.LicensePlate) ? null : request.LicensePlate.Trim().ToUpperInvariant(),
            WorkingStatus = workingStatus,
            CreatedAtUtc = now
        };
        db.ShipperProfiles.Add(shipper);

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await realtime.NotifyShippersChangedAsync(user.Id, "created");

        return Ok(new
        {
            shipper.Id,
            shipper.ShipperCode,
            user.FullName,
            user.Phone,
            shipper.VehicleType,
            shipper.LicensePlate,
            shipper.WorkingStatus,
            ActiveOrders = 0,
            CompletedOrders = 0
        });
    }

    [HttpPost("{id:long:min(1)}/status")]
    [Authorize(Roles = "ADMIN,DISPATCHER")]
    public async Task<ActionResult> UpdateStatus(
        ulong id,
        UpdateShipperStatusRequest request,
        CancellationToken cancellationToken)
    {
        var workingStatus = request.WorkingStatus.Trim().ToUpperInvariant();
        if (!AllowedStatuses.Contains(workingStatus))
            return BadRequest(new { message = "Trạng thái không hợp lệ." });

        var shipper = await db.ShipperProfiles.SingleOrDefaultAsync(s => s.Id == id, cancellationToken);
        if (shipper is null) return NotFound(new { message = "Không tìm thấy shipper." });

        shipper.WorkingStatus = workingStatus;
        await db.SaveChangesAsync(cancellationToken);
        await realtime.NotifyShippersChangedAsync(shipper.UserId, "status_changed");

        return Ok(new { shipper.Id, shipper.WorkingStatus });
    }

    [HttpPost("{id:long:min(1)}/activation-qr")]
    [Authorize(Roles = "ADMIN,DISPATCHER")]
    public async Task<ActionResult> CreateActivationQr(ulong id, CancellationToken cancellationToken)
    {
        var shipper = await db.ShipperProfiles
            .Include(s => s.User)
            .SingleOrDefaultAsync(s => s.Id == id, cancellationToken);
        if (shipper is null)
            return NotFound(new { message = "Không tìm thấy shipper." });

        var now = DateTime.UtcNow;
        var currentUserId = ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : (ulong?)null;

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var oldTokens = await db.ShipperActivationTokens
            .Where(t => t.ShipperId == shipper.Id && t.UsedAtUtc == null && t.RevokedAtUtc == null)
            .ToListAsync(cancellationToken);

        foreach (var old in oldTokens)
            old.RevokedAtUtc = now;

        var rawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .Replace("+", "-")
            .Replace("/", "_")
            .TrimEnd('=');

        var tokenHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawToken))).ToLowerInvariant();
        var expiresAtUtc = now.AddHours(24);

        db.ShipperActivationTokens.Add(new ShipperActivationToken
        {
            ShipperId = shipper.Id,
            TokenHash = tokenHash,
            ExpiresAtUtc = expiresAtUtc,
            CreatedByUserId = currentUserId,
            CreatedAtUtc = now
        });

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Ok(new
        {
            token = rawToken,
            activationPath = $"/activate?token={rawToken}",
            expiresAtUtc,
            shipper.ShipperCode,
            shipper.User.FullName,
            shipper.User.Email
        });
    }
}