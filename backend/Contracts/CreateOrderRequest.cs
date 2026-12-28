using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class CreateOrderRequest
{
    [StringLength(60, ErrorMessage = "Mã đơn hàng của shop không được vượt quá 60 ký tự.")]
    public string? ShopOrderCode { get; set; }

    [Required(ErrorMessage = "Vui lòng nhập tên người gửi.")]
    [StringLength(120)]
    public string SenderName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập số điện thoại người gửi.")]
    [RegularExpression(@"^0[0-9]{9}$", ErrorMessage = "Số điện thoại người gửi phải gồm 10 chữ số và bắt đầu bằng 0.")]
    public string SenderPhone { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập địa chỉ người gửi.")]
    [StringLength(500)]
    public string SenderAddress { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập tên người nhận.")]
    [StringLength(120)]
    public string ReceiverName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập số điện thoại người nhận.")]
    [RegularExpression(@"^0[0-9]{9}$", ErrorMessage = "Số điện thoại người nhận phải gồm 10 chữ số và bắt đầu bằng 0.")]
    public string ReceiverPhone { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập địa chỉ người nhận.")]
    [StringLength(500)]
    public string ReceiverAddress { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng chọn tỉnh/thành người nhận.")]
    [StringLength(20)]
    public string ReceiverProvinceCode { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng chọn phường/xã người nhận.")]
    [StringLength(20)]
    public string ReceiverWardCode { get; set; } = string.Empty;

    [Required]
    [StringLength(40)]
    public string ServiceType { get; set; } = "STANDARD";

    [Range(typeof(decimal), "0", "100000", ErrorMessage = "Trọng lượng phải từ 0 đến 100.000 kg.")]
    public decimal TotalWeight { get; set; }

    [Range(typeof(decimal), "0", "1000000000", ErrorMessage = "Cước phí phải từ 0 đến 1.000.000.000 ₫.")]
    public decimal ShippingFee { get; set; }

    [Range(typeof(decimal), "0", "1000000000", ErrorMessage = "Tiền COD phải từ 0 đến 1.000.000.000 ₫.")]
    public decimal CodAmount { get; set; }

    [StringLength(1000)]
    public string? Note { get; set; }

    [Required(ErrorMessage = "Vui lòng nhập nội dung hàng hóa.")]
    [StringLength(180)]
    public string ItemName { get; set; } = string.Empty;

    [Range(1, 10000, ErrorMessage = "Số lượng phải lớn hơn 0.")]
    public uint Quantity { get; set; } = 1;

    [Range(typeof(decimal), "0", "1000000000", ErrorMessage = "Giá trị khai báo phải từ 0 đến 1.000.000.000 ₫.")]
    public decimal DeclaredValue { get; set; }
}