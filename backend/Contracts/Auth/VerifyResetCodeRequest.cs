using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts.Auth;

public class VerifyResetCodeRequest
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
}