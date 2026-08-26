import SimpleBadge from '../components/Common/SimpleBadge.jsx'
import ManagementPage from '../shared/layouts/featurePage/ManagementPage.jsx';

const rows = [
  { id: 'CUS001', name: 'Shop ABC', phone: '0909 123 456', email: 'shopabc@gmail.com', orders: 1285, cod: '125.600.000 ₫', status: 'active' },
  { id: 'CUS002', name: 'Shop XYZ', phone: '0912 345 678', email: 'shopxyz@gmail.com', orders: 968, cod: '88.420.000 ₫', status: 'active' },
  { id: 'CUS003', name: 'Cửa hàng Minh Anh', phone: '0934 567 890', email: 'minhanh@gmail.com', orders: 427, cod: '42.180.000 ₫', status: 'active' },
  { id: 'CUS004', name: 'Thời trang Nova', phone: '0987 654 321', email: 'nova@gmail.com', orders: 115, cod: '9.760.000 ₫', status: 'locked' },
]
const config = {
  title: 'Quản lý khách hàng', description: 'Quản lý shop, khách gửi hàng và lịch sử sử dụng dịch vụ', actionLabel: 'Thêm khách hàng', rowKey: 'id', rows,
  searchKeys: ['id', 'name', 'phone', 'email'], searchPlaceholder: 'Tìm tên, số điện thoại hoặc email', emptyTitle: 'Không tìm thấy khách hàng',
  statuses: [{ value: 'active', label: 'Đang hoạt động' }, { value: 'locked', label: 'Tạm khóa' }],
  formTitle: 'Thêm khách hàng', formDescription: 'Tạo tài khoản shop hoặc khách gửi hàng.', submitLabel: 'Thêm khách hàng',
  formFields: [{ name: 'name', label: 'Tên shop / Khách hàng', required: true, placeholder: 'Shop ABC' }, { name: 'phone', label: 'Số điện thoại', required: true, placeholder: '09xx xxx xxx' }, { name: 'email', label: 'Email', type: 'email', required: true, placeholder: 'shop@example.com' }, { name: 'status', label: 'Trạng thái', type: 'select', required: true, defaultValue: 'active', options: [{ value: 'active', label: 'Đang hoạt động' }, { value: 'locked', label: 'Tạm khóa' }] }],
  createRow: (values, count) => ({ id: `CUS${String(count + 1).padStart(3, '0')}`, ...values, orders: 0, cod: '0 ₫' }),
  metrics: [{ icon: '♧', label: 'Tổng khách hàng', value: '3.842', note: '+126 tháng này', tone: 'blue' }, { icon: '+', label: 'Khách mới', value: '48', note: '+12,5%', tone: 'green' }, { icon: '▤', label: 'Đơn trung bình', value: '18,6', note: 'mỗi khách/tháng', tone: 'purple' }, { icon: '₫', label: 'COD phát sinh', value: '2,8 tỷ', note: 'tháng này', tone: 'orange' }],
  columns: [{ key: 'id', label: 'Mã khách hàng' }, { key: 'name', label: 'Tên shop / Khách hàng' }, { key: 'phone', label: 'Số điện thoại' }, { key: 'email', label: 'Email' }, { key: 'orders', label: 'Tổng đơn' }, { key: 'cod', label: 'Tổng COD' }, { key: 'status', label: 'Trạng thái', render: (row) => <SimpleBadge tone={row.status === 'active' ? 'green' : 'red'}>{row.status === 'active' ? 'Hoạt động' : 'Tạm khóa'}</SimpleBadge> }, { key: 'action', label: 'Thao tác', render: () => <button className="row-action">•••</button> }],
}
function CustomersPage() { return <ManagementPage config={config} /> }
export default CustomersPage
