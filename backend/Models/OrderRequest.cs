namespace HNExpress.Api.Models;

public class OrderRequest
{
    public ulong Id { get; set; }

    public ulong OrderId { get; set; }

    public string TrackingNumber { get; set; } = string.Empty;

    public ulong CreatedByUserId { get; set; }

    public string RequestType { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string Status { get; set; } = "OPEN";

    public string? StaffReply { get; set; }

    public ulong? HandledByUserId { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public DateTime UpdatedAtUtc { get; set; }

    public Order Order { get; set; } = null!;

    public User CreatedByUser { get; set; } = null!;

    public User? HandledByUser { get; set; }
}
