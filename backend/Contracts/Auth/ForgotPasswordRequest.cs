using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts.Auth;

public class ForgotPasswordRequest
{
    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Invalid email address.")]
    [StringLength(
        180,
        ErrorMessage = "Email cannot exceed 180 characters."
    )]
    public string Email { get; set; } = string.Empty;
}