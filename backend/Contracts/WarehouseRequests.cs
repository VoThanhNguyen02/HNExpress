using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class CreateWarehouseRequest
{
    [Required(ErrorMessage = "Vui lòng nhập mã kho.")]
    [StringLength(30)]
    public string Code { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập tên kho / bưu cục.")]
    [StringLength(180)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [StringLength(40)]
    public string WarehouseType { get; set; } = "POST_OFFICE";

    [Required(ErrorMessage = "Vui lòng nhập tỉnh/thành.")]
    [StringLength(100)]
    public string Province { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập quận/huyện.")]
    [StringLength(100)]
    public string District { get; set; } = string.Empty;

    [StringLength(100)]
    public string? Ward { get; set; }

    [Required(ErrorMessage = "Vui lòng nhập địa chỉ cụ thể.")]
    [StringLength(300)]
    public string AddressLine { get; set; } = string.Empty;

    [StringLength(20)]
    public string? Phone { get; set; }
}

public class ToggleWarehouseStatusRequest
{
    public bool IsActive { get; set; }
}

public class WarehouseScanRequest
{
    [Range(1, uint.MaxValue, ErrorMessage = "Vui lòng chọn kho / bưu cục.")]
    public uint WarehouseId { get; set; }

    [Required]
    [StringLength(40)]
    public string TrackingNumber { get; set; } = string.Empty;

    [Required]
    [StringLength(20)]
    public string Action { get; set; } = "CHECK_IN";

    [StringLength(1000)]
    public string? Note { get; set; }
}
