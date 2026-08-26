import SimpleBadge from '../components/Common/SimpleBadge.jsx'
import ManagementPage from '../shared/layouts/featurePage/ManagementPage.jsx';

const rows = [
  { id: 'HUB-HCM-01', name: 'Kho trung tâm HCM', city: 'TP. HCM', manager: 'Trần Minh Khoa', inventory: 638, inbound: 452, outbound: 388, status: 'active' },
  { id: 'HUB-HN-02', name: 'Kho nguồn Hà Nội', city: 'Hà Nội', manager: 'Nguyễn Thu Hà', inventory: 426, inbound: 318, outbound: 290, status: 'active' },
  { id: 'HUB-DN-01', name: 'Bưu cục Đà Nẵng', city: 'Đà Nẵng', manager: 'Lê Quốc Nam', inventory: 184, inbound: 126, outbound: 114, status: 'active' },
  { id: 'HUB-CT-01', name: 'Bưu cục Cần Thơ', city: 'Cần Thơ', manager: 'Phạm Hải Yến', inventory: 92, inbound: 70, outbound: 65, status: 'maintenance' },
]
const config = {
  title: 'Kho / Bưu cục', description: 'Quản lý nhập kho, xuất kho và tồn hàng tại các điểm vận hành', actionLabel: 'Thêm kho', rowKey: 'id', rows,
  searchKeys: ['id', 'name', 'city', 'manager'], searchPlaceholder: 'Tìm mã kho, tên kho hoặc thành phố', emptyTitle: 'Không tìm thấy kho',
  statuses: [{ value: 'active', label: 'Đang hoạt động' }, { value: 'maintenance', label: 'Bảo trì' }],
  formTitle: 'Thêm kho / Bưu cục', formDescription: 'Khai báo điểm vận hành mới trong hệ thống.', submitLabel: 'Thêm kho',
  formFields: [{ name: 'name', label: 'Tên kho / Bưu cục', required: true, placeholder: 'Kho trung tâm HCM' }, { name: 'city', label: 'Tỉnh thành', required: true, placeholder: 'TP. Hồ Chí Minh' }, { name: 'manager', label: 'Người quản lý', required: true, placeholder: 'Nguyễn Văn A' }, { name: 'status', label: 'Trạng thái', type: 'select', required: true, defaultValue: 'active', options: [{ value: 'active', label: 'Đang hoạt động' }, { value: 'maintenance', label: 'Bảo trì' }] }],
  createRow: (values, count) => ({ id: `HUB-NEW-${String(count + 1).padStart(2, '0')}`, ...values, inventory: 0, inbound: 0, outbound: 0 }),
  metrics: [{ icon: '⌂', label: 'Tổng kho / bưu cục', value: '18', note: '12 tỉnh thành', tone: 'blue' }, { icon: '↓', label: 'Nhập kho hôm nay', value: '966', note: '+6,2%', tone: 'green' }, { icon: '↑', label: 'Xuất kho hôm nay', value: '857', note: '+4,8%', tone: 'purple' }, { icon: '▤', label: 'Tồn kho', value: '1.340', note: '42 đơn quá 24h', tone: 'orange' }],
  columns: [{ key: 'id', label: 'Mã kho' }, { key: 'name', label: 'Tên kho / Bưu cục' }, { key: 'city', label: 'Tỉnh thành' }, { key: 'manager', label: 'Quản lý' }, { key: 'inventory', label: 'Tồn kho' }, { key: 'inbound', label: 'Nhập hôm nay' }, { key: 'outbound', label: 'Xuất hôm nay' }, { key: 'status', label: 'Trạng thái', render: (row) => <SimpleBadge tone={row.status === 'active' ? 'green' : 'orange'}>{row.status === 'active' ? 'Hoạt động' : 'Bảo trì'}</SimpleBadge> }, { key: 'action', label: 'Thao tác', render: () => <button className="row-action">•••</button> }],
}
function WarehousesPage() { return <ManagementPage config={config} /> }
export default WarehousesPage
