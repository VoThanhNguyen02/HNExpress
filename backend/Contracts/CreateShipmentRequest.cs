using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class CreateShipmentRequest
{
    [Required, StringLength(120)]
    public string SenderName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập địa chỉ người nhận.")]
    [StringLength(500, ErrorMessage = "Địa chỉ không được vượt quá 500 ký tự.")]
    public string ReceiverAddress { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập số điện thoại người gửi.")]
    [RegularExpression(
       @"^0[0-9]{9}$",
       ErrorMessage = "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0."
   )]
    public string SenderPhone { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng chọn tỉnh/thành người nhận.")]
    [StringLength(20)]
    public string ReceiverProvinceCode { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng chọn phường/xã người nhận.")]
    [StringLength(20)]
    public string ReceiverWardCode { get; set; } = string.Empty;

    [StringLength(60, ErrorMessage = "Mã đơn hàng của shop không được vượt quá 60 ký tự.")]
    public string ShopOrderCode { get; set; } = string.Empty;

    [Required, StringLength(120)]
    public string ReceiverName { get; set; } = string.Empty;
}