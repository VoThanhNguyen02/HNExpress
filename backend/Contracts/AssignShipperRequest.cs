using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class AssignShipperRequest
{
    [Range(1, long.MaxValue, ErrorMessage = "Vui lòng chọn shipper hợp lệ.")]
    public ulong ShipperId { get; set; }
}