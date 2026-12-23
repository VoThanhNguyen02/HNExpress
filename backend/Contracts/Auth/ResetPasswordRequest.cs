using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts.Auth;

public class ResetPasswordRequest
{
    [Required(ErrorMessage = "Vui lòng nhập email.")]
    [EmailAddress(ErrorMessage = "Email không hợp lệ.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập mã xác minh.")]
    [RegularExpression(
        @"^\d{6}$",
        ErrorMessage = "Mã xác minh phải gồm đúng 6 chữ số."
    )]
    public string Code { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập mật khẩu mới.")]
    [StringLength(
        100,
        MinimumLength = 8,
        ErrorMessage = "Mật khẩu mới phải từ 8 đến 100 ký tự."
    )]
    public string NewPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng xác nhận mật khẩu.")]
    [Compare(
        nameof(NewPassword),
        ErrorMessage = "Mật khẩu xác nhận không khớp."
    )]
    public string ConfirmPassword { get; set; } = string.Empty;
}
