namespace HNExpress.Api.Models;

public class ShipperProfile
{
    public ulong Id { get; set; }

    public ulong UserId { get; set; }

    public string ShipperCode { get; set; } = string.Empty;

    public string? VehicleType { get; set; }

    public string? LicensePlate { get; set; }

    public string? IdentityNumber { get; set; }

    public string WorkingStatus { get; set; } = "OFFLINE";

    public decimal? CurrentLatitude { get; set; }

    public decimal? CurrentLongitude { get; set; }

    public DateTime? LocationUpdatedAtUtc { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public User User { get; set; } = null!;
}