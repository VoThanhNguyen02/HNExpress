namespace HNExpress.Api.Models;

public class Warehouse
{
    public uint Id { get; set; }

    public string Code { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string WarehouseType { get; set; } = "POST_OFFICE";

    public string Province { get; set; } = string.Empty;

    public string District { get; set; } = string.Empty;

    public string? Ward { get; set; }

    public string AddressLine { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAtUtc { get; set; }
}
