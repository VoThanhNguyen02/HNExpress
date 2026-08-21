using HNExpress.Api.Data;
using HNExpress.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using HNExpress.Api.Contracts.Auth;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.Authorization;

namespace HNExpress.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(
    AppDbContext db,
    IPasswordHasher<User> passwordHasher,
    IConfiguration configuration
) : ControllerBase
{
    [Authorize]
    [HttpGet("me")]
    public IActionResult Me()
    {
        return Ok(new
        {
            id = User.FindFirstValue(ClaimTypes.NameIdentifier),
            fullName = User.FindFirstValue(ClaimTypes.Name),
            email = User.FindFirstValue(JwtRegisteredClaimNames.Email),
            roles = User.FindAll(ClaimTypes.Role)
                .Select(claim => claim.Value)
                .ToList()
        });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var normalizedEmail = request.Email
            .Trim()
            .ToLowerInvariant();

        var user = await db.Users.SingleOrDefaultAsync(
            user => user.Email == normalizedEmail
        );


        if (user is null || !user.IsActive)
        {
            return Unauthorized(new
            {
                message = "Email or password is invalid."
            });
        }

        var passwordResult = passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            request.Password

        );

        if (passwordResult == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new
            {
                message = "Email or password is invalid."
            });
        }

        var roles = await db.UserRoles
        .Where(userRole => userRole.UserId == user.Id)
        .Select(userRole => userRole.Role.Code)
        .ToListAsync();

        var accessToken = CreateToken(user, roles);

        user.LastLoginAtUtc = DateTime.UtcNow;
        user.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync();
        return Ok(new
        {
            message = "Login successful.",
            accessToken,
            tokentype = "Bearer",
            expiresInMinutes = configuration.GetValue<int>(
                "Jwt:ExpiresInMinutes"
                ),
            user = new
            {
                user.Id,
                user.FullName,
                user.Email,
                user.Phone,
                roles
            }
        });


    }



    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var normalizedEmail = request.Email
    .Trim()
    .ToLowerInvariant();

        var emailExists = await db.Users.AnyAsync(
            user => user.Email == normalizedEmail
        );

        if (emailExists)
        {
            return Conflict(new
            {
                message = "Email already exists."
            });
        }


        var normalizedPhone = request.Phone.Trim();

        var phoneExists = await db.Users.AnyAsync(
            user => user.Phone == normalizedPhone
        );

        if (phoneExists)
        {
            return Conflict(new
            {
                message = "Phone Number already exists."
            });
        }

        var customerRole = await db.Roles.SingleOrDefaultAsync(
        role => role.Code == "CUSTOMER" && role.IsActive
            );

        if (customerRole is null)
        {
            return StatusCode(500, new
            {
                message = "Customer role is not configured."
            });
        }


        var now = DateTime.UtcNow;

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = normalizedEmail,
            Phone = normalizedPhone,
            PasswordHash = string.Empty,
            IsActive = true,
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };
        user.PasswordHash = passwordHasher.HashPassword(
            user,
             request.Password
             );

        var userRole = new UserRole
        {
            User = user,
            Role = customerRole,
            AssignedByUserId = null,
            AssignedAtUtc = now
        };

        db.Users.Add(user);
        db.UserRoles.Add(userRole);

        await db.SaveChangesAsync();

        return StatusCode(201, new
        {
            message = "Account registered successfully.",
            user = new
            {
                user.Id,
                user.FullName,
                user.Email,
                user.Phone
            },
            role = customerRole.Code
        });


    }

    private string CreateToken(User user, IEnumerable<string> roles)
    {
        var jwtKey = configuration["Jwt:Key"]
            ?? throw new InvalidOperationException("Jwt:Key is not configured.");

        var jwtIssuer = configuration["Jwt:Issuer"]
            ?? throw new InvalidOperationException("Jwt:Issuer is not configured.");

        var jwtAudience = configuration["Jwt:Audience"]
            ?? throw new InvalidOperationException("Jwt:Audience is not configured.");

        var expiresInMinutes = configuration.GetValue<int>(
            "Jwt:ExpiresInMinutes"
        );

        var claims = new List<Claim>
    {
        new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
        new(JwtRegisteredClaimNames.Email, user.Email),
        new(ClaimTypes.NameIdentifier, user.Id.ToString()),
        new(ClaimTypes.Name, user.FullName)
    };

        claims.AddRange(
            roles.Select(role => new Claim(ClaimTypes.Role, role))
        );

        var securityKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(jwtKey)
        );

        var credentials = new SigningCredentials(
            securityKey,
            SecurityAlgorithms.HmacSha256
        );

        var token = new JwtSecurityToken(
            issuer: jwtIssuer,
            audience: jwtAudience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(expiresInMinutes),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

}
