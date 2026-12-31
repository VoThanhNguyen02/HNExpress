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
        if (!environment.IsDevelopment() && !IsEmailConfigured())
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
                deliveryMode = environment.IsDevelopment() && !IsEmailConfigured() ? "development-log" : "email",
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

        if (IsEmailConfigured())
        {
            await SendEmailAsync(
                user.Email,
                "HN Express - Password reset",
                $"Your verification code is {code}. It expires in 10 minutes."
            );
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
            deliveryMode = environment.IsDevelopment() && !IsEmailConfigured() ? "development-log" : "email",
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
                message = "Sai email hoặc mật khẩu."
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
                message = "Sai email hoặc mật khẩu."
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
                user.AvatarUrl,
                roles
            }
        });


    }



    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var normalizedPhone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim();
        var smtpHost = configuration["Smtp:Host"];

        if (!environment.IsDevelopment() && !IsEmailConfigured())
            return StatusCode(503, new { message = "Dịch vụ gửi email chưa được cấu hình." });

        var customerRole = await db.Roles.SingleOrDefaultAsync(
            role => role.Code == "CUSTOMER" && role.IsActive
        );

        if (customerRole is null)
            return StatusCode(500, new { message = "Chưa cấu hình vai trò CUSTOMER." });

        var now = DateTime.UtcNow;
        var existingUser = await db.Users.SingleOrDefaultAsync(user => user.Email == normalizedEmail);

        if (existingUser is not null && existingUser.IsActive)
            return Conflict(new { message = "Email này đã được đăng ký." });

        if (normalizedPhone is not null)
        {
            var phoneTaken = await db.Users.AnyAsync(
                user => user.Phone == normalizedPhone && (existingUser == null || user.Id != existingUser.Id)
            );
            if (phoneTaken)
                return Conflict(new { message = "Số điện thoại này đã được sử dụng." });
        }

        await using var transaction = await db.Database.BeginTransactionAsync();

        User user;
        if (existingUser is null)
        {
            user = new User
            {
                FullName = request.FullName.Trim(),
                Email = normalizedEmail,
                Phone = normalizedPhone,
                PasswordHash = string.Empty,
                IsActive = false,
                CreatedAtUtc = now,
                UpdatedAtUtc = now
            };
            user.PasswordHash = passwordHasher.HashPassword(user, request.Password);

            db.Users.Add(user);
            db.UserRoles.Add(new UserRole
            {
                User = user,
                Role = customerRole,
                AssignedByUserId = null,
                AssignedAtUtc = now
            });
            await db.SaveChangesAsync();
        }
        else
        {
            user = existingUser;
            user.FullName = request.FullName.Trim();
            user.Phone = normalizedPhone;
            user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
            user.UpdatedAtUtc = now;

            var oldCodes = await db.EmailVerificationCodes
                .Where(c => c.UserId == user.Id && c.UsedAtUtc == null && c.ExpiresAtUtc > now)
                .ToListAsync();
            foreach (var oldCode in oldCodes)
                oldCode.ExpiresAtUtc = now;
        }

        var code = await CreateAndSendVerificationCodeAsync(user, now);
        await transaction.CommitAsync();

        await SendVerificationEmailOrLogAsync(user.Email, code);

        return StatusCode(201, new
        {
            message = "Đã gửi mã xác minh 6 chữ số tới email của bạn.",
            email = user.Email,
            deliveryMode = environment.IsDevelopment() && !IsEmailConfigured() ? "development-log" : "email",
            expiresInMinutes = 10
        });
    }

    [AllowAnonymous]
    [HttpPost("verify-email")]
    public async Task<IActionResult> VerifyEmail(VerifyEmailRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var now = DateTime.UtcNow;

        var user = await db.Users.SingleOrDefaultAsync(u => u.Email == normalizedEmail);
        if (user is null)
            return BadRequest(new { message = "Mã xác minh không hợp lệ hoặc đã hết hạn." });

        if (user.IsActive)
            return Ok(new { message = "Email đã được xác minh trước đó. Bạn có thể đăng nhập ngay." });

        var record = await db.EmailVerificationCodes
            .Where(c => c.UserId == user.Id && c.UsedAtUtc == null && c.ExpiresAtUtc > now)
            .OrderByDescending(c => c.CreatedAtUtc)
            .FirstOrDefaultAsync();

        if (record is null || record.FailedAttempts >= 5)
            return BadRequest(new { message = "Mã xác minh không hợp lệ hoặc đã hết hạn." });

        var verifyResult = passwordHasher.VerifyHashedPassword(user, record.CodeHash, request.Code.Trim());
        if (verifyResult == PasswordVerificationResult.Failed)
        {
            record.FailedAttempts += 1;
            if (record.FailedAttempts >= 5)
                record.ExpiresAtUtc = now;
            await db.SaveChangesAsync();
            await transaction.CommitAsync();
            return BadRequest(new { message = "Mã xác minh không chính xác." });
        }

        record.UsedAtUtc = now;
        user.IsActive = true;
        user.UpdatedAtUtc = now;

        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(new
        {
            message = "Xác minh email thành công! Bạn có thể đăng nhập ngay."
        });
    }

    [AllowAnonymous]
    [HttpPost("resend-verification")]
    public async Task<IActionResult> ResendVerification(ResendVerificationRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var smtpHost = configuration["Smtp:Host"];

        if (!environment.IsDevelopment() && !IsEmailConfigured())
            return StatusCode(503, new { message = "Dịch vụ gửi email chưa được cấu hình." });

        var user = await db.Users.SingleOrDefaultAsync(u => u.Email == normalizedEmail && !u.IsActive);
        if (user is null)
            return Ok(new
            {
                message = "Nếu tài khoản chưa xác minh tồn tại, mã mới đã được gửi tới email.",
                deliveryMode = environment.IsDevelopment() && !IsEmailConfigured() ? "development-log" : "email"
            });

        var now = DateTime.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync();

        var oldCodes = await db.EmailVerificationCodes
            .Where(c => c.UserId == user.Id && c.UsedAtUtc == null && c.ExpiresAtUtc > now)
            .ToListAsync();
        foreach (var oldCode in oldCodes)
            oldCode.ExpiresAtUtc = now;

        var code = await CreateAndSendVerificationCodeAsync(user, now);
        await transaction.CommitAsync();

        await SendVerificationEmailOrLogAsync(user.Email, code);

        return Ok(new
        {
            message = "Đã gửi lại mã xác minh 6 chữ số tới email của bạn.",
            deliveryMode = environment.IsDevelopment() && !IsEmailConfigured() ? "development-log" : "email",
            expiresInMinutes = 10
        });
    }

    private async Task<string> CreateAndSendVerificationCodeAsync(User user, DateTime now)
    {
        var code = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
        db.EmailVerificationCodes.Add(new EmailVerificationCode
        {
            UserId = user.Id,
            CodeHash = passwordHasher.HashPassword(user, code),
            ExpiresAtUtc = now.AddMinutes(10),
            UsedAtUtc = null,
            FailedAttempts = 0,
            CreatedAtUtc = now
        });
        await db.SaveChangesAsync();
        return code;
    }

    private async Task SendVerificationEmailOrLogAsync(string toEmail, string code)
    {
        if (IsEmailConfigured())
        {
            try
            {
                await SendEmailAsync(
                    toEmail,
                    "HN Express - Xac minh dang ky tai khoan",
                    $"Ma xac minh dang ky tai khoan HN Express cua ban la: {code}. Ma co hieu luc trong 10 phut."
                );
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "SMTP failed while sending verification email to {Email}.", toEmail);
                if (environment.IsDevelopment())
                {
                    logger.LogInformation("Fallback Dev OTP for {Email}: {Code}", toEmail, code);
                    return;
                }
                throw;
            }
        }
        else if (environment.IsDevelopment())
        {
            logger.LogInformation("Email verification code for {Email}: {Code}", toEmail, code);
        }
    }

    private bool IsEmailConfigured() =>
        !string.IsNullOrWhiteSpace(configuration["Brevo:ApiKey"]) ||
        !string.IsNullOrWhiteSpace(configuration["Smtp:Host"]);

    private async Task SendEmailAsync(string toEmail, string subject, string body)
    {
        var brevoApiKey = configuration["Brevo:ApiKey"]?.Trim();
        if (!string.IsNullOrWhiteSpace(brevoApiKey))
        {
            var senderEmail = configuration["Brevo:SenderEmail"]?.Trim()
                ?? configuration["Smtp:From"]?.Trim()
                ?? throw new InvalidOperationException("Brevo:SenderEmail is required.");
            var senderName = configuration["Brevo:SenderName"]?.Trim() ?? "HN Express";

            using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(12) };
            http.DefaultRequestHeaders.Add("api-key", brevoApiKey);
            var payload = new
            {
                sender = new { name = senderName, email = senderEmail },
                to = new[] { new { email = toEmail } },
                subject,
                textContent = body
            };
            using var content = new StringContent(
                System.Text.Json.JsonSerializer.Serialize(payload),
                Encoding.UTF8,
                "application/json");
            var res = await http.PostAsync("https://api.brevo.com/v3/smtp/email", content);
            if (!res.IsSuccessStatusCode)
            {
                var detail = await res.Content.ReadAsStringAsync();
                throw new InvalidOperationException($"Brevo API failed ({(int)res.StatusCode}): {detail}");
            }
            return;
        }

        var smtpHost = configuration["Smtp:Host"]!.Trim();
        var smtpFrom = configuration["Smtp:From"]?.Trim()
            ?? throw new InvalidOperationException("Smtp:From is required.");
        var smtpUsername = configuration["Smtp:Username"]?.Trim();
        var smtpPassword = configuration["Smtp:Password"];

        using var smtp = new SmtpClient(smtpHost, configuration.GetValue("Smtp:Port", 587))
        {
            DeliveryMethod = SmtpDeliveryMethod.Network,
            UseDefaultCredentials = false,
            EnableSsl = configuration.GetValue("Smtp:EnableSsl", true),
            Credentials = new NetworkCredential(smtpUsername, smtpPassword),
            Timeout = 10000
        };

        using var mail = new MailMessage
        {
            From = new MailAddress(smtpFrom, "HN Express", Encoding.UTF8),
            Subject = subject,
            Body = body,
            SubjectEncoding = Encoding.UTF8,
            BodyEncoding = Encoding.UTF8,
            HeadersEncoding = Encoding.UTF8,
            IsBodyHtml = false
        };
        mail.To.Add(toEmail);

        await smtp.SendMailAsync(mail);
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
