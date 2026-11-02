using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts.Auth;

public class ResetPasswordRequest
{
    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Invalid email address.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Verification code is required.")]
    [RegularExpression(
        @"^\d{6}$",
        ErrorMessage = "Verification code must contain 6 digits."
    )]
    public string Code { get; set; } = string.Empty;

    [Required(ErrorMessage = "New password is required.")]
    [StringLength(
        100,
        MinimumLength = 8,
        ErrorMessage =
            "New password must be between 8 and 100 characters."
    )]
    public string NewPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "Please confirm your password.")]
    [Compare(
        nameof(NewPassword),
        ErrorMessage = "Passwords do not match."
    )]
    public string ConfirmPassword { get; set; } = string.Empty;
}