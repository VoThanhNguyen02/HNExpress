namespace HNExpress.Api.Models;

public class ShipperAssignment
{
    public ulong Id { get; set; }

    public ulong OrderId { get; set; }

    public ulong ShipperId { get; set; }

    public ulong? AssignedByUserId { get; set; }

    public string AssignmentStatus { get; set; } = "ASSIGNED";

    public DateTime AssignedAtUtc { get; set; }

    public DateTime? AcceptedAtUtc { get; set; }

    public DateTime? CompletedAtUtc { get; set; }

    public Order Order { get; set; } = null!;

    public ShipperProfile Shipper { get; set; } = null!;

    public User? AssignedByUser { get; set; }
}