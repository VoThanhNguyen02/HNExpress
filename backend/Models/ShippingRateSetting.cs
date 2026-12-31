namespace HNExpress.Api.Models;

public class ShippingRateSetting
{
    public uint Id { get; set; }

    public string ServiceType { get; set; } = string.Empty;

    public string DisplayName { get; set; } = string.Empty;

    public decimal BaseFee { get; set; }

    public decimal StepFee { get; set; }

    public decimal InsuranceThreshold { get; set; }

    public decimal InsuranceRate { get; set; }

    public DateTime UpdatedAtUtc { get; set; }
}
