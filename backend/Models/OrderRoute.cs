namespace HNExpress.Api.Models;

public class OrderRoute
{
    public ulong Id { get; set; }

    public ulong OrderId { get; set; }

    public uint WarehouseId { get; set; }

    public uint SequenceNumber { get; set; }

    public string RouteStatus { get; set; } = "WAITING";

    public DateTime? ExpectedArrivalAtUtc { get; set; }

    public DateTime? ArrivedAtUtc { get; set; }

    public DateTime? DepartedAtUtc { get; set; }

    public Order Order { get; set; } = null!;

    public Warehouse Warehouse { get; set; } = null!;
}
