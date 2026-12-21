namespace HNExpress.Api.Models;

public class Order
{
    public ulong Id { get; set; }

    public string TrackingNumber { get; set; } = string.Empty;

    public string? ShopOrderCode { get; set; }

    public ulong CustomerId { get; set; }

    public uint? OriginWarehouseId { get; set; }

    public uint? DestinationWarehouseId { get; set; }

    public string SenderName { get; set; } = string.Empty;

    public string SenderPhone { get; set; } = string.Empty;

    public string SenderAddress { get; set; } = string.Empty;

    public string ReceiverName { get; set; } = string.Empty;

    public string ReceiverPhone { get; set; } = string.Empty;

    public string ReceiverAddress { get; set; } = string.Empty;

    public string ReceiverProvinceCode { get; set; } = string.Empty;

    public string ReceiverWardCode { get; set; } = string.Empty;

    public string ServiceType { get; set; } = "STANDARD";

    public string CurrentStatus { get; set; } = "CREATED";

    public decimal TotalWeight { get; set; }

    public decimal ShippingFee { get; set; }

    public decimal CodAmount { get; set; }

    public string? Note { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public DateTime UpdatedAtUtc { get; set; }

    public CustomerProfile Customer { get; set; } = null!;

    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();

    public ICollection<OrderStatusHistory> StatusHistory { get; set; } = new List<OrderStatusHistory>();
}