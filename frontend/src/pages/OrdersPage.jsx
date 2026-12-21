import { useMemo, useState, useEffect } from 'react'
import { apiRequest } from '../services/apiClient.js'
import StatusBadge from '../components/StatusBadge.jsx'

const orderTabs = [
  { id: 'all', label: 'Tất cả' },
  { id: 'CREATED', label: 'Mới tạo' },
  { id: 'WAITING_PICKUP', label: 'Chờ lấy hàng' },
  { id: 'PICKED_UP', label: 'Đã lấy hàng' },
  { id: 'AT_ORIGIN_WAREHOUSE', label: 'Nhập kho nguồn' },
  { id: 'IN_TRANSIT', label: 'Đang trung chuyển' },
  { id: 'AT_DESTINATION_WAREHOUSE', label: 'Tới kho đích' },
  { id: 'OUT_FOR_DELIVERY', label: 'Đang giao' },
  { id: 'DELIVERED', label: 'Giao thành công' },
  { id: 'DELIVERY_FAILED', label: 'Giao thất bại' },
  { id: 'RETURNING', label: 'Đang hoàn' },
  { id: 'RETURNED', label: 'Đã hoàn' },
  { id: 'CANCELLED', label: 'Đã hủy' },
]

function OrdersPage({ onCreateOrder, onSelectOrder }) {
  const [orders, setOrders] = useState([])
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadOrders() {
      try {
        const shipments = []
        for (let page = 1; ; page++) {
          const batch = await apiRequest(
            `/api/orders?page=${page}&pageSize=100`,
          )
          shipments.push(...batch)
          if (batch.length < 100) break
        }

        setOrders(
          shipments.map((item) => ({
            id: item.id,
            code: item.trackingNumber,
            receiver: item.receiverName,
            destination: item.receiverAddress || '-',
            shopOrderCode: item.shopOrderCode || '',
            content: item.itemSummary || '-',
            createdAt: new Date(
              item.createdAtUtc.endsWith('Z')
                ? item.createdAtUtc
                : `${item.createdAtUtc}Z`,
            ).toLocaleString('vi-VN'),
            weight: `${Number(item.totalWeight || 0)} kg`,
            fee: Number(item.shippingFee) || 0,
            cod: Number(item.codAmount) || 0,
            status: item.currentStatus,
          })),
        )
      } catch (error) {
        setLoadError(error.message)
      } finally {
        setLoading(false)
      }
    }

    loadOrders()
  }, [])
  const [activeTab, setActiveTab] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [searchKeyword, setSearchKeyword] = useState('')
  const filteredOrders = useMemo(
    () =>
      orders.filter((order) => {
        const matchesTab = activeTab === 'all' || order.status === activeTab
        const query = searchKeyword.trim().toLowerCase()
        return (
          matchesTab &&
          (!query ||
            order.code.toLowerCase().includes(query) ||
            order.shopOrderCode.toLowerCase().includes(query) ||
            order.receiver.toLowerCase().includes(query))
        )
      }),
    [orders, activeTab, searchKeyword],
  )
  const totalCod = filteredOrders.reduce((sum, order) => sum + order.cod, 0)
  const totalFee = filteredOrders.reduce((sum, order) => sum + order.fee, 0)

  function clearFilters() {
    setKeyword('')
    setSearchKeyword('')
    setActiveTab('all')
  }

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>Quản lý đơn hàng</h2>
          <p>Theo dõi và quản lý toàn bộ đơn vận chuyển</p>
        </div>
        <button
          className="primary-button"
          type="button"
          onClick={onCreateOrder}
        >
          + Tạo đơn hàng
        </button>
      </div>

      {loading && <p role="status">Đang tải vận đơn...</p>}
      {loadError && <p role="alert">{loadError}</p>}
      <div className="order-tabs">
        {orderTabs.map((tab) => (
          <button
            key={tab.id}
            className={`order-tab ${activeTab === tab.id ? 'order-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span>{tab.label}</span>
            <strong>
              {(tab.id === 'all'
                ? orders.length
                : orders.filter((order) => order.status === tab.id).length
              ).toLocaleString('vi-VN')}
            </strong>
          </button>
        ))}
      </div>
      <article className="orders-panel">
        <div className="order-filters">
          <label className="filter-field filter-field--search">
            <span>Mã vận đơn</span>
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Nhập mã vận đơn, mã shop hoặc người nhận"
            />
          </label>
          <label className="filter-field">
            <span>Từ ngày</span>
            <input type="date" defaultValue="2026-08-06" />
          </label>
          <label className="filter-field">
            <span>Đến ngày</span>
            <input type="date" defaultValue="2026-08-12" />
          </label>
          <label className="filter-field">
            <span>Loại giao</span>
            <select defaultValue="all">
              <option value="all">Tất cả</option>
              <option value="partial">Giao một phần</option>
              <option value="normal">Giao toàn bộ</option>
            </select>
          </label>
          <div className="filter-actions">
            <button className="secondary-button" onClick={clearFilters}>
              Xóa lọc
            </button>
            <button
              className="primary-button"
              onClick={() => setSearchKeyword(keyword)}
            >
              Tìm kiếm
            </button>
          </div>
        </div>
        <div className="orders-toolbar">
          <span>
            Đã chọn: <strong>0</strong>
          </span>
          <div>
            <button disabled>Hủy (0)</button>
            <button disabled>In (0)</button>
            <button className="export-button">
              ↓ Xuất dữ liệu ({filteredOrders.length})
            </button>
            <button>⚙ Cấu hình cột</button>
          </div>
        </div>
        <div className="orders-table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>
                  <input type="checkbox" aria-label="Chọn tất cả" />
                </th>
                <th>Mã vận đơn</th>
                <th>Người nhận</th>
                <th>Địa chỉ chi tiết</th>
                <th>Nội dung hàng hóa</th>
                <th>Thời gian tạo đơn</th>
                <th>Trọng lượng</th>
                <th>Cước phí</th>
                <th>COD</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.code}>
                  <td>
                    <input type="checkbox" aria-label={`Chọn ${order.code}`} />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="tracking-code tracking-link"
                      onClick={() => onSelectOrder(order.id)}
                    >
                      {order.code}
                    </button>
                    {order.shopOrderCode && (
                      <div className="shop-order-code">
                        Shop: {order.shopOrderCode}
                      </div>
                    )}
                  </td>
                  <td>{order.receiver}</td>
                  <td>{order.destination}</td>
                  <td>{order.content}</td>
                  <td>{order.createdAt}</td>
                  <td>{order.weight}</td>
                  <td>{order.fee.toLocaleString('vi-VN')} ₫</td>
                  <td>{order.cod.toLocaleString('vi-VN')} ₫</td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                  <td>
                    <button className="row-action">•••</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !loadError && filteredOrders.length === 0 && (
            <div className="empty-orders">
              <div className="empty-box">⌑</div>
              <h3>Tạm thời chưa có dữ liệu</h3>
              <p>Hãy thay đổi bộ lọc hoặc tạo đơn hàng mới.</p>
            </div>
          )}
        </div>
        <div className="orders-summary">
          <span>
            Hiển thị: <strong>{filteredOrders.length} đơn hàng</strong>
          </span>
          <span>
            COD thực thu: <strong>{totalCod.toLocaleString('vi-VN')} ₫</strong>
          </span>
          <span>
            Tổng cước phí: <strong>{totalFee.toLocaleString('vi-VN')} ₫</strong>
          </span>
        </div>
      </article>
    </section>
  )
}

export default OrdersPage
