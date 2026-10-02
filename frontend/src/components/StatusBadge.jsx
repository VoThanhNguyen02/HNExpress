const labels = {
  CREATED: 'Mới tạo',
  WaitingPickup: 'Chờ lấy hàng',
  PickedUp: 'Đã lấy hàng',
  InTransit: 'Đang vận chuyển',
  Delivering: 'Đang giao',
  Delivered: 'Đã giao',
  Failed: 'Giao thất bại',
  Returned: 'Hoàn hàng',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`status-badge status-${status}`}>
      {labels[status] || status}
    </span>
  )
}
