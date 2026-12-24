using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts.Auth;

public class VerifyEmailRequest
{
    [Required(ErrorMessage = "Vui lòng nhập email.")]
    [EmailAddress(ErrorMessage = "Email không hợp lệ.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập mã xác minh.")]
    [RegularExpression(@"^\d{6}$", ErrorMessage = "Mã xác minh phải gồm đúng 6 chữ số.")]
    public string Code { get; set; } = string.Empty;
}

public class ResendVerificationRequest
{
    [Required(ErrorMessage = "Vui lòng nhập email.")]
    [EmailAddress(ErrorMessage = "Email không hợp lệ.")]
    public string Email { get; set; } = string.Empty;
}
