using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class ShipperCodReconcileRequest
{
    [Range(1, long.MaxValue, ErrorMessage = "Vui lòng chọn shipper.")]
    public ulong ShipperId { get; set; }
}

public class CustomerCodReconcileRequest
{
    [Range(1, long.MaxValue, ErrorMessage = "Vui lòng chọn khách hàng.")]
    public ulong CustomerId { get; set; }
}
