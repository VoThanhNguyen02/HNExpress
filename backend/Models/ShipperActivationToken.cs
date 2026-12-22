namespace HNExpress.Api.Models;

public class ShipperActivationToken
{
    public ulong Id { get; set; }

    public ulong ShipperId { get; set; }

    public string TokenHash { get; set; } = string.Empty;

    public DateTime ExpiresAtUtc { get; set; }

    public DateTime? UsedAtUtc { get; set; }

    public DateTime? RevokedAtUtc { get; set; }

    public ulong? CreatedByUserId { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public ShipperProfile Shipper { get; set; } = null!;

    public User? CreatedByUser { get; set; }
}
