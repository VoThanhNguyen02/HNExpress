using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class ShipperDeliverRequest
{
    [StringLength(1000)]
    public string? Note { get; set; }

    public string? ProofImageUrl { get; set; }

    public string? SignatureUrl { get; set; }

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

public class ActivateShipperRequest
{
    [Required(ErrorMessage = "Thiếu mã kích hoạt.")]
    [StringLength(200)]
    public string Token { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập mật khẩu mới.")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "Mật khẩu phải từ 8 đến 100 ký tự.")]
    public string NewPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng xác nhận mật khẩu.")]
    [Compare(nameof(NewPassword), ErrorMessage = "Xác nhận mật khẩu không khớp.")]
    public string ConfirmPassword { get; set; } = string.Empty;
}
