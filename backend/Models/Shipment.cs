namespace HNExpress.Api.Models;

public class Shipment
{
    public int Id { get; set; }

    public string TrackingNumber { get; set; } = string.Empty;

    public string SenderName { get; set; } = string.Empty;

    public string SenderPhone { get; set; } = string.Empty;

    public string ReceiverName { get; set; } = string.Empty;

    public string ReceiverAddress { get; set; } = string.Empty;
    public string ReceiverProvinceCode { get; set; } = string.Empty;

    public string ReceiverWardCode { get; set; } = string.Empty;

    public string ShopOrderCode { get; set; } = string.Empty;

    public string Status { get; set; } = "Pending";

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}