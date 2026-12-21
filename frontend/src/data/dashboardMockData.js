export const stats = [
  {
    label: 'Tổng đơn hôm nay',
    value: 12530,
    trend: 12.5,
    icon: '▤',
    color: '#2563eb',
    softColor: '#eaf1ff',
  },
  {
    label: 'Chờ lấy hàng',
    value: 421,
    trend: 9,
    icon: '◷',
    color: '#f59e0b',
    softColor: '#fff6df',
  },
  {
    label: 'Trong kho',
    value: 638,
    trend: 5,
    icon: '⌂',
    color: '#4f46e5',
    softColor: '#eeedff',
  },
  {
    label: 'Đang trung chuyển',
    value: 302,
    trend: 2,
    icon: '▰',
    color: '#7c3aed',
    softColor: '#f2eaff',
  },
  {
    label: 'Đang giao',
    value: 511,
    trend: 8,
    icon: '➜',
    color: '#0891b2',
    softColor: '#e6f8fb',
  },
  {
    label: 'Giao thành công',
    value: 9812,
    trend: 21.1,
    icon: '✓',
    color: '#16a34a',
    softColor: '#eaf8ee',
  },
  {
    label: 'Thất bại / Hoàn',
    value: 169,
    trend: -4,
    icon: '!',
    color: '#dc2626',
    softColor: '#fff0f0',
  },
]

export const chartData = [34, 48, 42, 61, 55, 68, 64, 82, 78, 93, 87, 104]

export const statusDistribution = [
  { label: 'Giao thành công', value: 78.3, color: '#16a34a' },
  { label: 'Đang giao', value: 8.2, color: '#2563eb' },
  { label: 'Đang trung chuyển', value: 6.4, color: '#7c3aed' },
  { label: 'Chờ lấy hàng', value: 4.3, color: '#f59e0b' },
  { label: 'Thất bại / Hoàn', value: 2.8, color: '#ef4444' },
]

export const recentShipments = [
  {
    code: 'HNEXP0000125',
    customer: 'Shop ABC',
    destination: 'Hà Nội',
    cod: 450000,
    status: 'WAITING_PICKUP',
  },
  {
    code: 'HNEXP0000126',
    customer: 'Shop XYZ',
    destination: 'Đà Nẵng',
    cod: 320000,
    status: 'PICKED_UP',
  },
  {
    code: 'HNEXP0000127',
    customer: 'Lê Văn C',
    destination: 'Hải Phòng',
    cod: 0,
    status: 'IN_TRANSIT',
  },
  {
    code: 'HNEXP0000128',
    customer: 'Phạm Văn D',
    destination: 'Cần Thơ',
    cod: 280000,
    status: 'OUT_FOR_DELIVERY',
  },
  {
    code: 'HNEXP0000129',
    customer: 'Hoàng Thị E',
    destination: 'TP. HCM',
    cod: 150000,
    status: 'DELIVERED',
  },
]

export const topShippers = [
  ['Nguyễn Văn A', 125],
  ['Trần Văn B', 115],
  ['Lê Văn C', 112],
  ['Phạm Văn D', 105],
  ['Hoàng Văn E', 98],
]
