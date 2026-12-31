namespace HNExpress.Api.Models;

public class Product
{
    public ulong Id { get; set; }

    public ulong UserId { get; set; }

    public string SkuCode { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public decimal WeightKg { get; set; }

    public decimal? LengthCm { get; set; }

    public decimal? WidthCm { get; set; }

    public decimal? HeightCm { get; set; }

    public decimal DeclaredValue { get; set; }

    public decimal DefaultCod { get; set; }

    public string? Note { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAtUtc { get; set; }

    public DateTime UpdatedAtUtc { get; set; }

    public User User { get; set; } = null!;
}
