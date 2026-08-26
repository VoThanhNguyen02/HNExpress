import SimpleBadge from '../components/Common/SimpleBadge.jsx'
import ManagementPage from '../shared/layouts/featurePage/ManagementPage.jsx';

const rows = [
  { id: 'REC-260812-01', customer: 'Shop ABC', period: '01/08 - 07/08/2026', orders: 286, collected: '82.450.000 ₫', fee: '4.820.000 ₫', payable: '77.630.000 ₫', status: 'pending' },
  { id: 'REC-260812-02', customer: 'Shop XYZ', period: '01/08 - 07/08/2026', orders: 194, collected: '54.260.000 ₫', fee: '3.140.000 ₫', payable: '51.120.000 ₫', status: 'approved' },
  { id: 'REC-260812-03', customer: 'Cửa hàng Minh Anh', period: '01/08 - 07/08/2026', orders: 108, collected: '31.980.000 ₫', fee: '1.760.000 ₫', payable: '30.220.000 ₫', status: 'paid' },
]
const config = {
  title: 'COD & Đối soát', description: 'Theo dõi tiền thu hộ, phí vận chuyển và thanh toán cho khách hàng', actionLabel: 'Tạo kỳ đối soát', rowKey: 'id', rows,
  searchKeys: ['id', 'customer', 'period'], searchPlaceholder: 'Tìm mã đối soát hoặc khách hàng', emptyTitle: 'Không tìm thấy kỳ đối soát',
  statuses: [{ value: 'pending', label: 'Chờ duyệt' }, { value: 'approved', label: 'Đã duyệt' }, { value: 'paid', label: 'Đã thanh toán' }],
  formTitle: 'Tạo kỳ đối soát', formDescription: 'Khởi tạo kỳ COD mới cho khách hàng.', submitLabel: 'Tạo đối soát',
  formFields: [{ name: 'customer', label: 'Khách hàng', required: true, placeholder: 'Shop ABC' }, { name: 'period', label: 'Kỳ đối soát', required: true, placeholder: '08/08 - 14/08/2026' }, { name: 'collected', label: 'COD đã thu', required: true, placeholder: '0 ₫' }, { name: 'fee', label: 'Cước phí', required: true, placeholder: '0 ₫' }, { name: 'payable', label: 'Phải thanh toán', required: true, placeholder: '0 ₫' }, { name: 'status', label: 'Trạng thái', type: 'select', required: true, defaultValue: 'pending', options: [{ value: 'pending', label: 'Chờ duyệt' }, { value: 'approved', label: 'Đã duyệt' }] }],
  createRow: (values, count) => ({ id: `REC-NEW-${String(count + 1).padStart(2, '0')}`, ...values, orders: 0 }),
  metrics: [{ icon: '₫', label: 'COD đã thu', value: '8,46 tỷ', note: '+18,2%', tone: 'green' }, { icon: '◷', label: 'Chờ đối soát', value: '426 triệu', note: '18 kỳ', tone: 'orange' }, { icon: '✓', label: 'Đã thanh toán', value: '7,82 tỷ', note: '92,4%', tone: 'blue' }, { icon: '!', label: 'Chênh lệch', value: '12,8 triệu', note: 'Cần xử lý', tone: 'red' }],
  columns: [{ key: 'id', label: 'Mã đối soát' }, { key: 'customer', label: 'Khách hàng' }, { key: 'period', label: 'Kỳ đối soát' }, { key: 'orders', label: 'Số đơn' }, { key: 'collected', label: 'COD đã thu' }, { key: 'fee', label: 'Cước phí' }, { key: 'payable', label: 'Phải thanh toán' }, { key: 'status', label: 'Trạng thái', render: (row) => <SimpleBadge tone={row.status === 'paid' ? 'green' : row.status === 'approved' ? 'blue' : 'orange'}>{row.status === 'paid' ? 'Đã thanh toán' : row.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt'}</SimpleBadge> }, { key: 'action', label: 'Thao tác', render: () => <button className="row-action">•••</button> }],
}
function CodPage() { return <ManagementPage config={config} /> }
export default CodPage
