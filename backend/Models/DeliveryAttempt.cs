namespace HNExpress.Api.Models;

public class DeliveryAttempt
{
    public ulong Id { get; set; }

    public ulong OrderId { get; set; }

    public ulong ShipperId { get; set; }

    public byte AttemptNumber { get; set; }

    public string Result { get; set; } = string.Empty;

    public string? FailureReason { get; set; }

    public string? ProofImageUrl { get; set; }

    public string? SignatureUrl { get; set; }

    public decimal? Latitude { get; set; }

    public decimal? Longitude { get; set; }

    public DateTime AttemptedAtUtc { get; set; }

    public Order Order { get; set; } = null!;

    public ShipperProfile Shipper { get; set; } = null!;
}
