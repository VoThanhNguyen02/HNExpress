using System.ComponentModel.DataAnnotations;


namespace HNExpress.Api.Contracts.Auth;

public class RegisterRequest
{


    [Required(ErrorMessage = "Full Name is required.")]
    [StringLength(120, ErrorMessage = "Full Name cannot exceed 120 characters.")]
    public string FullName { get; set; } = string.Empty;



    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Invalid email address.")]
    [StringLength(180, ErrorMessage = "Email cannot exceed 180 characters.")]
    public string Email { get; set; } = string.Empty;



    [Required(ErrorMessage = "Phone number is required.")]
    [RegularExpression(
     @"^0\d{9}$",
     ErrorMessage = "Phone number must contain 10 digits and start with 0."
 )]
    public string Phone { get; set; } = string.Empty;



    [Required(ErrorMessage = "Password is required.")]
    [StringLength(
    100,
    MinimumLength = 8,
    ErrorMessage = "Password must be between 8 and 100 characters."
)]
    public string Password { get; set; } = string.Empty;



    [Required(ErrorMessage = "Please confirm your password.")]
    [Compare(nameof(Password), ErrorMessage = "Passwords do not match.")]
    public string ConfirmPassword { get; set; } = string.Empty;


}