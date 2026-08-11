namespace HNExpress.Api.Models;

public class Shipment
{
    public int Id { get; set; }
    public required string TrackingNumber { get; set; }
    public required string SenderName { get; set; }
    public required string ReceiverName { get; set; }
    public string Status { get; set; } = "Created";
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

