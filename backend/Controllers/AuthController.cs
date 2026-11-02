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
using System.Security.Cryptography;
using Microsoft.AspNetCore.RateLimiting;
using System.Net;
using System.Net.Mail;

namespace HNExpress.Api.Controllers;

[ApiController]
[Route("api/auth")]
[EnableRateLimiting("auth")]
public class AuthController(
    AppDbContext db,
    IPasswordHasher<User> passwordHasher,
    IConfiguration configuration,
    ILogger<AuthController> logger,
    IWebHostEnvironment environment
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
            email = User.FindFirstValue(ClaimTypes.Email),
            roles = User.FindAll(ClaimTypes.Role)
                .Select(claim => claim.Value)
                .ToList()
        });
    }

    [AllowAnonymous]
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(
    ForgotPasswordRequest request
)
    {
        var smtpHost = configuration["Smtp:Host"];
        if (!environment.IsDevelopment() && string.IsNullOrWhiteSpace(smtpHost))
            return StatusCode(503, new { message = "Password recovery email is not configured." });

        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var normalizedEmail = request.Email
            .Trim()
            .ToLowerInvariant();

        const string responseMessage =
            "If an account exists for this email, " +
            "a verification code has been sent.";

        var user = await db.Users.SingleOrDefaultAsync(
            user =>
                user.Email == normalizedEmail &&
                user.IsActive
        );

        if (user is null)
        {
            return Ok(new
            {
                message = responseMessage,
                deliveryMode = environment.IsDevelopment() && string.IsNullOrWhiteSpace(smtpHost) ? "development-log" : "email",
                expiresInMinutes = 10
            });
        }

        var now = DateTime.UtcNow;

        var previousCodes = await db.PasswordResetCodes
            .Where(resetCode =>
                resetCode.UserId == user.Id &&
                resetCode.UsedAtUtc == null &&
                resetCode.ExpiresAtUtc > now
            )
            .ToListAsync();

        foreach (var previousCode in previousCodes)
        {
            previousCode.ExpiresAtUtc = now;
        }

        var code = RandomNumberGenerator
            .GetInt32(100000, 1000000)
            .ToString();

        var resetCode = new PasswordResetCode
        {
            UserId = user.Id,
            CodeHash = passwordHasher.HashPassword(
                user,
                code
            ),
            ExpiresAtUtc = now.AddMinutes(10),
            VerifiedAtUtc = null,
            UsedAtUtc = null,
            FailedAttempts = 0,
            CreatedAtUtc = now
        };

        db.PasswordResetCodes.Add(resetCode);

        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        if (!string.IsNullOrWhiteSpace(smtpHost))
        {
            using var smtp = new SmtpClient(smtpHost, configuration.GetValue("Smtp:Port", 587))
            {
                EnableSsl = configuration.GetValue("Smtp:EnableSsl", true),
                Credentials = new NetworkCredential(configuration["Smtp:Username"], configuration["Smtp:Password"])
            };
            using var mail = new MailMessage(
                configuration["Smtp:From"] ?? throw new InvalidOperationException("Smtp:From is required."),
                user.Email, "HN Express - Password reset", $"Your verification code is {code}. It expires in 10 minutes.");
            mail.From = new MailAddress(
configuration["Smtp:From"]!,
"HN Express"
);
            await smtp.SendMailAsync(mail);
        }
        else if (environment.IsDevelopment())
        {
            logger.LogInformation(
                "Password reset code for {Email}: {Code}",
                user.Email,
                code
            );
        }

        return Ok(new
        {
            message = responseMessage,
            deliveryMode = environment.IsDevelopment() && string.IsNullOrWhiteSpace(smtpHost) ? "development-log" : "email",
            expiresInMinutes = 10
        });
    }

    [AllowAnonymous]
    [HttpPost("verify-reset-code")]
    public async Task<IActionResult> VerifyResetCode(
    VerifyResetCodeRequest request
)


    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var normalizedEmail = request.Email
            .Trim()
            .ToLowerInvariant();

        var user = await db.Users.SingleOrDefaultAsync(
            user =>
                user.Email == normalizedEmail &&
                user.IsActive
        );

        if (user is null)
        {
            return BadRequest(new
            {
                message =
                    "Verification code is invalid or expired."
            });
        }

        var now = DateTime.UtcNow;

        var resetCode = await db.PasswordResetCodes
            .Where(item =>
                item.UserId == user.Id &&
                item.UsedAtUtc == null &&
                item.ExpiresAtUtc > now &&
                item.FailedAttempts < 5
            )
            .OrderByDescending(item => item.CreatedAtUtc)
            .FirstOrDefaultAsync();

        if (resetCode is null)
        {
            return BadRequest(new
            {
                message =
                    "Verification code is invalid or expired."
            });
        }

        var verificationResult =
            passwordHasher.VerifyHashedPassword(
                user,
                resetCode.CodeHash,
                request.Code
            );

        if (verificationResult ==
            PasswordVerificationResult.Failed)
        {
            resetCode.FailedAttempts++;

            if (resetCode.FailedAttempts >= 5)
            {
                resetCode.ExpiresAtUtc = now;
            }

            await db.SaveChangesAsync();
            await transaction.CommitAsync();

            return BadRequest(new
            {
                message =
                    "Verification code is invalid or expired."
            });
        }

        resetCode.VerifiedAtUtc = now;

        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(new
        {
            message = "Verification code is valid."
        });
    }

    [AllowAnonymous]
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(
        ResetPasswordRequest request
    )
    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var normalizedEmail = request.Email
            .Trim()
            .ToLowerInvariant();

        var user = await db.Users.SingleOrDefaultAsync(
            user =>
                user.Email == normalizedEmail &&
                user.IsActive
        );

        if (user is null)
        {
            return BadRequest(new
            {
                message =
                    "Reset request is invalid or expired."
            });
        }

        var now = DateTime.UtcNow;

        var resetCode = await db.PasswordResetCodes
            .Where(item =>
                item.UserId == user.Id &&
                item.VerifiedAtUtc != null &&
                item.UsedAtUtc == null &&
                item.ExpiresAtUtc > now &&
                item.FailedAttempts < 5
            )
            .OrderByDescending(item => item.CreatedAtUtc)
            .FirstOrDefaultAsync();

        if (resetCode is null)
        {
            return BadRequest(new
            {
                message =
                    "Reset request is invalid or expired."
            });
        }

        var verificationResult =
            passwordHasher.VerifyHashedPassword(
                user,
                resetCode.CodeHash,
                request.Code
            );

        if (verificationResult ==
            PasswordVerificationResult.Failed)
        {
            resetCode.FailedAttempts++;

            if (resetCode.FailedAttempts >= 5)
            {
                resetCode.ExpiresAtUtc = now;
            }

            await db.SaveChangesAsync();
            await transaction.CommitAsync();

            return BadRequest(new
            {
                message =
                    "Reset request is invalid or expired."
            });
        }

        user.PasswordHash = passwordHasher.HashPassword(
            user,
            request.NewPassword
        );

        user.UpdatedAtUtc = now;
        resetCode.UsedAtUtc = now;

        var otherActiveCodes = await db.PasswordResetCodes
            .Where(item =>
                item.UserId == user.Id &&
                item.Id != resetCode.Id &&
                item.UsedAtUtc == null &&
                item.ExpiresAtUtc > now
            )
            .ToListAsync();

        foreach (var otherCode in otherActiveCodes)
        {
            otherCode.ExpiresAtUtc = now;
        }

        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(new
        {
            message = "Password has been reset successfully."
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
        .Where(userRole => userRole.UserId == user.Id && userRole.Role.IsActive)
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
            tokenType = "Bearer",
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
