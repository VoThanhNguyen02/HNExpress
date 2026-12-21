namespace HNExpress.Api.Models;

public class OrderItem
{
    public ulong Id { get; set; }

    public ulong OrderId { get; set; }

    public string ItemName { get; set; } = string.Empty;

    public uint Quantity { get; set; } = 1;

    public decimal Weight { get; set; }

    public decimal DeclaredValue { get; set; }

    public string? Description { get; set; }

    public Order Order { get; set; } = null!;
}