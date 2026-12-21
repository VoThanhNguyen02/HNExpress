using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class CreateShipperRequest
{
    [Required(ErrorMessage = "Vui lòng nhập họ tên shipper.")]
    [StringLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập email đăng nhập.")]
    [EmailAddress(ErrorMessage = "Email không hợp lệ.")]
    [StringLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập số điện thoại.")]
    [RegularExpression(@"^0[0-9]{9}$", ErrorMessage = "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0.")]
    public string Phone { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập mật khẩu ban đầu.")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "Mật khẩu phải từ 8 đến 100 ký tự.")]
    public string Password { get; set; } = string.Empty;

    [StringLength(40)]
    public string? VehicleType { get; set; }

    [StringLength(20)]
    public string? LicensePlate { get; set; }

    [StringLength(30)]
    public string WorkingStatus { get; set; } = "AVAILABLE";
}

public class UpdateShipperStatusRequest
{
    [Required]
    [StringLength(30)]
    public string WorkingStatus { get; set; } = string.Empty;
}