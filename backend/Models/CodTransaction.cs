namespace HNExpress.Api.Models;

public class CodTransaction
{
    public ulong Id { get; set; }

    public ulong OrderId { get; set; }

    public ulong? ShipperId { get; set; }

    public string TransactionType { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    public string Status { get; set; } = "PENDING";

    public string? ReferenceCode { get; set; }

    public DateTime? CollectedAtUtc { get; set; }

    public DateTime? ReconciledAtUtc { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public Order Order { get; set; } = null!;

    public ShipperProfile? Shipper { get; set; }
}
