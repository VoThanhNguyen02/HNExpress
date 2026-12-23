namespace HNExpress.Api.Models;

public class CodReconciliation
{
    public ulong Id { get; set; }

    public string ReconciliationCode { get; set; } = string.Empty;

    public ulong? CreatedByUserId { get; set; }

    public string ReconciliationType { get; set; } = string.Empty;

    public string Status { get; set; } = "DRAFT";

    public decimal TotalAmount { get; set; }

    public uint TotalOrders { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public DateTime? ConfirmedAtUtc { get; set; }

    public User? CreatedByUser { get; set; }

    public ICollection<CodReconciliationItem> Items { get; set; } = new List<CodReconciliationItem>();
}
