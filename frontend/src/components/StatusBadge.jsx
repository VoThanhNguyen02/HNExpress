const labels = {
  CREATED: 'Mới tạo',
  WAITING_PICKUP: 'Chờ lấy hàng',
  PICKED_UP: 'Đã lấy hàng',
  AT_ORIGIN_WAREHOUSE: 'Nhập kho hàng',
  IN_TRANSIT: 'Đang trung chuyển',
  AT_DESTINATION_WAREHOUSE: 'Tới kho đích',
  OUT_FOR_DELIVERY: 'Đang giao hàng',
  DELIVERED: 'Giao thành công',
  DELIVERY_FAILED: 'Giao thất bại',
  RETURNING: 'Đang trả hàng',
  RETURNED: 'Đã trả hàng',
  CANCELLED: 'Đã hủy',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`status-badge status-${status}`}>
      {labels[status] || status}
    </span>
  )
}
