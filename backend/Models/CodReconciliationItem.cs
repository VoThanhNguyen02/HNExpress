namespace HNExpress.Api.Models;

public class CodReconciliationItem
{
    public ulong Id { get; set; }

    public ulong ReconciliationId { get; set; }

    public ulong OrderId { get; set; }

    public decimal CodAmount { get; set; }

    public string ItemStatus { get; set; } = "PENDING";

    public DateTime CreatedAtUtc { get; set; }

    public CodReconciliation Reconciliation { get; set; } = null!;

    public Order Order { get; set; } = null!;
}
