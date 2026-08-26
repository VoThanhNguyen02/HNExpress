import { useMemo, useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import PrimaryButton from '../components/ui/Button/PrimaryButton.jsx';

const orderTabs = [
  { id: 'all', label: 'Tất cả', count: 12530 },
  { id: 'WaitingPickup', label: 'Chờ lấy hàng', count: 421 },
  { id: 'PickedUp', label: 'Đã lấy hàng', count: 336 },
  { id: 'InTransit', label: 'Đang vận chuyển', count: 302 },
  { id: 'Delivering', label: 'Đang giao', count: 511 },
  { id: 'Delivered', label: 'Giao thành công', count: 9812 },
  { id: 'Failed', label: 'Giao thất bại', count: 28 },
  { id: 'Returned', label: 'Hoàn hàng', count: 490 },
]

const orders = [
  { code: 'HNEXP0000125', receiver: 'Nguyễn Văn A', destination: 'Hà Nội', content: 'Quần áo', createdAt: '12/08/2026 08:25', weight: '1,2 kg', fee: 32000, cod: 450000, status: 'WaitingPickup' },
  { code: 'HNEXP0000126', receiver: 'Trần Thị B', destination: 'Đà Nẵng', content: 'Mỹ phẩm', createdAt: '12/08/2026 09:10', weight: '0,8 kg', fee: 28000, cod: 320000, status: 'PickedUp' },
  { code: 'HNEXP0000127', receiver: 'Lê Văn C', destination: 'Hải Phòng', content: 'Tài liệu', createdAt: '12/08/2026 09:45', weight: '0,4 kg', fee: 24000, cod: 0, status: 'InTransit' },
  { code: 'HNEXP0000128', receiver: 'Phạm Văn D', destination: 'Cần Thơ', content: 'Phụ kiện', createdAt: '12/08/2026 10:20', weight: '1,5 kg', fee: 35000, cod: 280000, status: 'Delivering' },
  { code: 'HNEXP0000129', receiver: 'Hoàng Thị E', destination: 'TP. HCM', content: 'Giày dép', createdAt: '12/08/2026 11:05', weight: '1,0 kg', fee: 30000, cod: 150000, status: 'Delivered' },
]

function OrdersPage() {
  const [activeTab, setActiveTab] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [searchKeyword, setSearchKeyword] = useState('')
  const filteredOrders = useMemo(() => orders.filter((order) => {
    const matchesTab = activeTab === 'all' || order.status === activeTab
    const query = searchKeyword.trim().toLowerCase()
    return matchesTab && (!query || order.code.toLowerCase().includes(query) || order.receiver.toLowerCase().includes(query))
  }), [activeTab, searchKeyword])
  const totalCod = filteredOrders.reduce((sum, order) => sum + order.cod, 0)
  const totalFee = filteredOrders.reduce((sum, order) => sum + order.fee, 0)

  function clearFilters() {
    setKeyword(''); setSearchKeyword(''); setActiveTab('all')
  }

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>Quản lý đơn hàng</h2>
          <p>Theo dõi và quản lý toàn bộ đơn vận chuyển</p>
        </div>
        <PrimaryButton>+ Tạo đơn hàng</PrimaryButton>
      </div>
      <div className="order-tabs">{orderTabs.map((tab) => <button key={tab.id} className={`order-tab ${activeTab === tab.id ? 'order-tab--active' : ''}`} onClick={() => setActiveTab(tab.id)}><span>{tab.label}</span><strong>{tab.count.toLocaleString('vi-VN')}</strong></button>)}</div>
      <article className="orders-panel">
        <div className="order-filters">
          <label className="filter-field filter-field--search"><span>Mã vận đơn</span><input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Nhập mã vận đơn hoặc người nhận" /></label>
          <label className="filter-field"><span>Từ ngày</span><input type="date" defaultValue="2026-08-06" /></label>
          <label className="filter-field"><span>Đến ngày</span><input type="date" defaultValue="2026-08-12" /></label>
          <label className="filter-field"><span>Loại giao</span><select defaultValue="all"><option value="all">Tất cả</option><option value="partial">Giao một phần</option><option value="normal">Giao toàn bộ</option></select></label>
          <div className="filter-actions"><button className="secondary-button" onClick={clearFilters}>Xóa lọc</button><button className="primary-button" onClick={() => setSearchKeyword(keyword)}>Tìm kiếm</button></div>
        </div>
        <div className="orders-toolbar"><span>Đã chọn: <strong>0</strong></span><div><button disabled>Hủy (0)</button><button disabled>In (0)</button><button className="export-button">↓ Xuất dữ liệu ({filteredOrders.length})</button><button>⚙ Cấu hình cột</button></div></div>
        <div className="orders-table-wrap"><table className="orders-table"><thead><tr><th><input type="checkbox" aria-label="Chọn tất cả" /></th><th>Mã vận đơn</th><th>Người nhận</th><th>Địa chỉ hành chính</th><th>Nội dung hàng hóa</th><th>Thời gian tạo đơn</th><th>Trọng lượng</th><th>Cước phí</th><th>COD</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{filteredOrders.map((order) => <tr key={order.code}><td><input type="checkbox" aria-label={`Chọn ${order.code}`} /></td><td><strong className="tracking-code">{order.code}</strong></td><td>{order.receiver}</td><td>{order.destination}</td><td>{order.content}</td><td>{order.createdAt}</td><td>{order.weight}</td><td>{order.fee.toLocaleString('vi-VN')} ₫</td><td>{order.cod.toLocaleString('vi-VN')} ₫</td><td><StatusBadge status={order.status} /></td><td><button className="row-action">•••</button></td></tr>)}</tbody></table>{filteredOrders.length === 0 && <div className="empty-orders"><div className="empty-box">⌑</div><h3>Tạm thời chưa có dữ liệu</h3><p>Hãy thay đổi bộ lọc hoặc tạo đơn hàng mới.</p></div>}</div>
        <div className="orders-summary"><span>Hiển thị: <strong>{filteredOrders.length} đơn hàng</strong></span><span>COD thực thu: <strong>{totalCod.toLocaleString('vi-VN')} ₫</strong></span><span>Tổng cước phí: <strong>{totalFee.toLocaleString('vi-VN')} ₫</strong></span></div>
      </article>
    </section>
  )
}

export default OrdersPage
