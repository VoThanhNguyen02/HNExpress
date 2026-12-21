namespace HNExpress.Api.Models;

public class OrderStatusHistory
{
    public ulong Id { get; set; }

    public ulong OrderId { get; set; }

    public ulong? ChangedByUserId { get; set; }

    public string? PreviousStatus { get; set; }

    public string NewStatus { get; set; } = string.Empty;

    public string? Location { get; set; }

    public string? Note { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public Order Order { get; set; } = null!;

    public User? ChangedByUser { get; set; }
}