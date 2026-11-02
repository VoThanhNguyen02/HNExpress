import { useMemo, useState, useEffect } from 'react'
import { apiRequest } from '../services/apiClient.js'
import StatusBadge from '../components/StatusBadge.jsx'

const orderTabs = [
  { id: 'all', label: 'Tất cả', count: 12530 },
  { id: 'CREATED', label: 'Mới tạo' },
  { id: 'WaitingPickup', label: 'Chờ lấy hàng', count: 421 },
  { id: 'PickedUp', label: 'Đã lấy hàng', count: 336 },
  { id: 'InTransit', label: 'Đang vận chuyển', count: 302 },
  { id: 'Delivering', label: 'Đang giao', count: 511 },
  { id: 'Delivered', label: 'Giao thành công', count: 9812 },
  { id: 'Failed', label: 'Giao thất bại', count: 28 },
  { id: 'Returned', label: 'Hoàn hàng', count: 490 },
]

function OrdersPage({ onCreateOrder }) {
  const [orders, setOrders] = useState([])
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [senderName, setSenderName] = useState('')
  const [senderPhone, setSenderPhone] = useState('')
  const [receiverName, setReceiverName] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  useEffect(() => {
    async function loadOrders() {
      try {
        const shipments = []
        for (let page = 1; ; page++) {
          const batch = await apiRequest(
            `/api/shipments?page=${page}&pageSize=100`,
          )
          shipments.push(...batch)
          if (batch.length < 100) break
        }

        setOrders(
          shipments.map((item) => ({
            code: item.trackingNumber,
            receiver: item.receiverName,
            destination: '-',
            content: '-',
            createdAt: new Date(
              item.createdAtUtc.endsWith('Z')
                ? item.createdAtUtc
                : `${item.createdAtUtc}Z`,
            ).toLocaleString('vi-VN'),
            weight: '-',
            fee: 0,
            cod: 0,
            status: item.status,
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
            order.receiver.toLowerCase().includes(query))
        )
      }),
    [orders, activeTab, searchKeyword],
  )
  const totalCod = filteredOrders.reduce((sum, order) => sum + order.cod, 0)
  const totalFee = filteredOrders.reduce((sum, order) => sum + order.fee, 0)

  async function createShipment() {
    if (isCreating) return

    if (!senderName.trim() || !receiverName.trim()) {
      setCreateError('Cậu nhập đủ tên người gửi và người nhận nhé.')
      return
    }

    setIsCreating(true)
    setCreateError('')

    try {
      const item = await apiRequest('/api/shipments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: senderName.trim(),
          senderPhone: senderPhone.trim(),
          receiverName: receiverName.trim(),
        }),
      })

      setOrders((current) => [
        {
          code: item.trackingNumber,
          receiver: item.receiverName,
          destination: '-',
          content: '-',
          createdAt: new Date(
            item.createdAtUtc.endsWith('Z')
              ? item.createdAtUtc
              : `${item.createdAtUtc}Z`,
          ).toLocaleString('vi-VN'),
          weight: '-',
          fee: 0,
          cod: 0,
          status: item.status,
        },
        ...current,
      ])

      setSenderName('')
      setReceiverName('')
      setSenderPhone('')
      setShowCreateForm(false)
      setKeyword('')
      setSearchKeyword('')
      setActiveTab('all')
    } catch (error) {
      setCreateError(error.message)
    } finally {
      setIsCreating(false)
    }
  }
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

      {showCreateForm && (
        <div className="shipment-modal-overlay">
          <div className="shipment-modal">
            <h3>Tạo đơn hàng mới</h3>

            <label className="filter-field">
              <span>người gửi</span>
              <input
                value={senderName}
                onChange={(event) => setSenderName(event.target.value)}
                placeholder="Nhập tên người gửi"
                maxLength={120}
                disabled={isCreating}
              />
            </label>

            <label className="filter-field">
              <span>Số điện thoại người gửi</span>
              <input
                type="tel"
                value={senderPhone}
                onChange={(event) => setSenderPhone(event.target.value)}
                placeholder="Ví dụ: 0901234567"
                maxLength={10}
                disabled={isCreating}
              />
            </label>

            <label className="filter-field">
              <span>Người nhận</span>
              <input
                value={receiverName}
                onChange={(event) => setReceiverName(event.target.value)}
                placeholder="Nhập tên người nhận"
                maxLength={120}
                disabled={isCreating}
              />
            </label>
            {createError && <p role="alert">{createError}</p>}
            <button
              className="primary-button"
              onClick={createShipment}
              disabled={isCreating}
            >
              {isCreating ? 'Đang lưu...' : 'Lưu vận đơn'}
            </button>
            <button
              className="secondary-button"
              onClick={() => setShowCreateForm(false)}
              disabled={isCreating}
            >
              Đóng
            </button>
          </div>
        </div>
      )}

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
              placeholder="Nhập mã vận đơn hoặc người nhận"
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
                <th>Địa chỉ hành chính</th>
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
                    <strong className="tracking-code">{order.code}</strong>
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
