namespace HNExpress.Api.Models;

public class PasswordResetCode
{
    public ulong Id { get; set; }

    public ulong UserId { get; set; }

    public string CodeHash { get; set; } = string.Empty;

    public DateTime ExpiresAtUtc { get; set; }

    public DateTime? VerifiedAtUtc { get; set; }

    public DateTime? UsedAtUtc { get; set; }

    public byte FailedAttempts { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public User User { get; set; } = null!;
}