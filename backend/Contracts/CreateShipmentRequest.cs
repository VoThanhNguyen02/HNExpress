using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class CreateShipmentRequest
{
    [Required, StringLength(120)]
    public string SenderName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập số điện thoại người gửi.")]
    [RegularExpression(
        @"^0[0-9]{9}$",
        ErrorMessage = "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0."
    )]
    public string SenderPhone { get; set; } = string.Empty;

    [Required, StringLength(120)]
    public string ReceiverName { get; set; } = string.Empty;
}