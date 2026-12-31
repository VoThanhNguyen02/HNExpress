using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class SaveProductRequest
{
    [Required(ErrorMessage = "Vui lòng nhập mã SKU.")]
    [StringLength(40)]
    public string SkuCode { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập tên sản phẩm.")]
    [StringLength(180)]
    public string Name { get; set; } = string.Empty;

    [Range(typeof(decimal), "0.01", "100000", ErrorMessage = "Trọng lượng phải từ 0.01 đến 100.000 kg.")]
    public decimal WeightKg { get; set; } = 0.5m;

    [Range(typeof(decimal), "0", "500", ErrorMessage = "Chiều dài không hợp lệ.")]
    public decimal? LengthCm { get; set; }

    [Range(typeof(decimal), "0", "500", ErrorMessage = "Chiều rộng không hợp lệ.")]
    public decimal? WidthCm { get; set; }

    [Range(typeof(decimal), "0", "500", ErrorMessage = "Chiều cao không hợp lệ.")]
    public decimal? HeightCm { get; set; }

    [Range(typeof(decimal), "0", "1000000000", ErrorMessage = "Giá trị khai báo tối đa 1 tỷ.")]
    public decimal DeclaredValue { get; set; }

    [Range(typeof(decimal), "0", "1000000000", ErrorMessage = "COD mặc định tối đa 1 tỷ.")]
    public decimal DefaultCod { get; set; }

    [StringLength(500)]
    public string? Note { get; set; }
}

public class CreateOrderRequestTicket
{
    [Required(ErrorMessage = "Vui lòng nhập mã vận đơn.")]
    [StringLength(40)]
    public string TrackingNumber { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng chọn loại yêu cầu.")]
    [StringLength(40)]
    public string RequestType { get; set; } = "EXPEDITE";

    [Required(ErrorMessage = "Vui lòng nhập tiêu đề.")]
    [StringLength(160)]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng mô tả chi tiết yêu cầu.")]
    [StringLength(1000)]
    public string Description { get; set; } = string.Empty;
}

public class UpdateOrderRequestStatus
{
    [Required]
    [StringLength(30)]
    public string Status { get; set; } = "IN_PROGRESS";

    [StringLength(1000)]
    public string? StaffReply { get; set; }
}

public class UpdateShippingRateItem
{
    [Required]
    [StringLength(40)]
    public string ServiceType { get; set; } = "STANDARD";

    [Required]
    [StringLength(100)]
    public string DisplayName { get; set; } = string.Empty;

    [Range(typeof(decimal), "0", "100000000")]
    public decimal BaseFee { get; set; }

    [Range(typeof(decimal), "0", "100000000")]
    public decimal StepFee { get; set; }

    [Range(typeof(decimal), "0", "1000000000")]
    public decimal InsuranceThreshold { get; set; }

    [Range(typeof(decimal), "0", "0.5")]
    public decimal InsuranceRate { get; set; }
}
