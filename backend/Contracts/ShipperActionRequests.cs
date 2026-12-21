using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class ShipperDeliverRequest
{
    [StringLength(1000)]
    public string? Note { get; set; }

    [StringLength(1000)]
    public string? ProofImageUrl { get; set; }

    [Range(-90, 90)]
    public decimal? Latitude { get; set; }

    [Range(-180, 180)]
    public decimal? Longitude { get; set; }
}

public class ShipperFailDeliveryRequest
{
    [Required(ErrorMessage = "Vui lòng chọn hoặc nhập lý do giao thất bại.")]
    [StringLength(500)]
    public string FailureReason { get; set; } = string.Empty;

    [Range(-90, 90)]
    public decimal? Latitude { get; set; }

    [Range(-180, 180)]
    public decimal? Longitude { get; set; }
}
