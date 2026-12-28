using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class CreateAdminUserRequest
{
    [Required(ErrorMessage = "Vui lòng nhập họ và tên.")]
    [StringLength(120, ErrorMessage = "Họ và tên tối đa 120 ký tự.")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập email.")]
    [EmailAddress(ErrorMessage = "Email không hợp lệ.")]
    [StringLength(180)]
    public string Email { get; set; } = string.Empty;

    [StringLength(20)]
    public string? Phone { get; set; }

    [Required(ErrorMessage = "Vui lòng nhập mật khẩu.")]
    [MinLength(8, ErrorMessage = "Mật khẩu phải có ít nhất 8 ký tự.")]
    public string Password { get; set; } = string.Empty;

    [MinLength(1, ErrorMessage = "Vui lòng chọn ít nhất 1 vai trò.")]
    public List<string> RoleCodes { get; set; } = [];
}

public class UpdateUserRolesRequest
{
    [MinLength(1, ErrorMessage = "Vui lòng chọn ít nhất 1 vai trò.")]
    public List<string> RoleCodes { get; set; } = [];
}

public class ToggleUserStatusRequest
{
    public bool IsActive { get; set; }
}