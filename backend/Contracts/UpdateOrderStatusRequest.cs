using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class UpdateOrderStatusRequest
{
    [Required(ErrorMessage = "Vui lòng chọn trạng thái mới.")]
    [StringLength(40)]
    public string NewStatus { get; set; } = string.Empty;

    [StringLength(300)]
    public string? Location { get; set; }

    [StringLength(1000)]
    public string? Note { get; set; }
}