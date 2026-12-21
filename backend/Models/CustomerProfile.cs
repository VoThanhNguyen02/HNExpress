namespace HNExpress.Api.Models;

public class CustomerProfile
{
    public ulong Id { get; set; }

    public ulong UserId { get; set; }

    public string CustomerCode { get; set; } = string.Empty;

    public string? CompanyName { get; set; }

    public string? TaxCode { get; set; }

    public string? DefaultAddress { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public User User { get; set; } = null!;
}