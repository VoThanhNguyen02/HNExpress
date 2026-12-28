import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'
import StatusBadge from '../components/StatusBadge.jsx'
import useAutoRefresh from '../hooks/useAutoRefresh.js'

const waitingStatuses = [
  'CREATED',
  'WAITING_PICKUP',
  'AT_DESTINATION_WAREHOUSE',
  'DELIVERY_FAILED',
  'RETURNING',
]
const activeStatuses = [
  'PICKED_UP',
  'AT_ORIGIN_WAREHOUSE',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
]

const shipperStatusLabels = {
  AVAILABLE: 'Sẵn sàng',
  BUSY: 'Đang giao',
  OFFLINE: 'Ngoại tuyến',
  SUSPENDED: 'Tạm khóa',
}

function DispatchPage({ user, onCreateOrder, onViewShippers }) {
  const roles = user?.roles || []
  const isStaff = roles.some((r) =>
    ['ADMIN', 'DISPATCHER', 'WAREHOUSE_STAFF'].includes(r),
  )
  const canAssign = roles.some((r) => ['ADMIN', 'DISPATCHER'].includes(r))

  const [orders, setOrders] = useState([])
  const [shippers, setShippers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const [selectedShipperId, setSelectedShipperId] = useState('')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [message, setMessage] = useState('')
  const [assigning, setAssigning] = useState(false)

  async function loadData({ silent = false } = {}) {
    if (!silent) setError('')
    try {
      const [orderList, shipperList] = await Promise.all([
        apiRequest('/api/orders?page=1&pageSize=100'),
        apiRequest('/api/shippers'),
      ])
      setOrders(orderList)
      setShippers(shipperList)
    } catch (err) {
      if (!silent) setError(err.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    if (isStaff) loadData()
    else setLoading(false)
  }, [isStaff])

  useAutoRefresh(() => loadData({ silent: true }), {
    topics: ['orders', 'shippers'],
    fallbackMs: 30000,
    enabled: isStaff && !assigning,
  })

  const waitingOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          waitingStatuses.includes(order.currentStatus) &&
          (serviceFilter === 'all' || order.serviceType === serviceFilter),
      ),
    [orders, serviceFilter],
  )

  const selectedOrder = orders.find(
    (o) => String(o.id) === String(selectedOrderId),
  )
  const availableShippers = shippers.filter(
    (s) => s.workingStatus !== 'SUSPENDED',
  )
  const readyCount = shippers.filter(
    (s) => s.workingStatus === 'AVAILABLE',
  ).length
  const activeOrdersCount = orders.filter((o) =>
    activeStatuses.includes(o.currentStatus),
  ).length
  const failedCount = orders.filter(
    (o) => o.currentStatus === 'DELIVERY_FAILED',
  ).length

  async function assignOrder() {
    if (!canAssign) {
      setMessage('Chỉ ADMIN hoặc DISPATCHER mới được phân công shipper.')
      return
    }
    if (!selectedOrderId || !selectedShipperId) {
      setMessage('Vui lòng chọn một đơn hàng và một shipper.')
      return
    }
    setAssigning(true)
    setMessage('')
    try {
      await apiRequest(`/api/orders/${selectedOrderId}/assign-shipper`, {
        method: 'POST',
        body: JSON.stringify({ shipperId: Number(selectedShipperId) }),
      })
      const shipper = shippers.find(
        (s) => String(s.id) === String(selectedShipperId),
      )
      setMessage(
        `Đã phân đơn ${selectedOrder?.trackingNumber || ''} cho ${shipper?.fullName || 'shipper'}.`,
      )
      setSelectedOrderId('')
      setSelectedShipperId('')
      await loadData()
    } catch (err) {
      setMessage(err.message)
    } finally {
      setAssigning(false)
    }
  }

  if (!isStaff) {
    return (
      <section className="dispatch-page">
        <article className="panel">
          <h3>Không có quyền truy cập</h3>
          <p>Trang Điều phối chỉ dành cho nhân viên vận hành.</p>
        </article>
      </section>
    )
  }

  return (
    <section className="dispatch-page">
      <div className="page-heading">
        <div>
          <h2>Điều phối đơn hàng</h2>
          <p>Phân công đơn hàng thực tế và theo dõi tải của shipper</p>
        </div>
        <button
          className="primary-button"
          type="button"
          onClick={onCreateOrder}
        >
          + Tạo đơn hàng
        </button>
      </div>

      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}

      <div className="dispatch-stats">
        <article>
          <span className="dispatch-stat-icon blue">▤</span>
          <div>
            <small>Chờ điều phối</small>
            <strong>{waitingOrders.length}</strong>
          </div>
          <em>dữ liệu thật</em>
        </article>
        <article>
          <span className="dispatch-stat-icon purple">⌁</span>
          <div>
            <small>Đang vận chuyển</small>
            <strong>{activeOrdersCount}</strong>
          </div>
          <em>trên {orders.length} đơn</em>
        </article>
        <article>
          <span className="dispatch-stat-icon green">♙</span>
          <div>
            <small>Shipper sẵn sàng</small>
            <strong>{readyCount}</strong>
          </div>
          <em>trên {shippers.length} người</em>
        </article>
        <article>
          <span className="dispatch-stat-icon orange">◷</span>
          <div>
            <small>Giao thất bại</small>
            <strong>{failedCount}</strong>
          </div>
          <em className="danger-text">Cần xử lý</em>
        </article>
      </div>

      {loading ? (
        <article className="panel">
          <p>Đang tải dữ liệu điều phối...</p>
        </article>
      ) : (
        <div className="dispatch-layout">
          <article className="panel dispatch-orders-panel">
            <div className="panel-heading">
              <div>
                <h3>Đơn cần phân công</h3>
                <p>Chọn một đơn để gán shipper</p>
              </div>
              <span className="panel-chip">{waitingOrders.length} đơn</span>
            </div>
            <div className="dispatch-filter-row">
              <label>
                <span>Loại dịch vụ</span>
                <select
                  value={serviceFilter}
                  onChange={(e) => setServiceFilter(e.target.value)}
                >
                  <option value="all">Tất cả dịch vụ</option>
                  <option value="SAME_DAY">Hỏa tốc</option>
                  <option value="EXPRESS">Nhanh</option>
                  <option value="STANDARD">Tiêu chuẩn</option>
                </select>
              </label>
            </div>
            <div className="dispatch-order-list">
              {waitingOrders.length === 0 ? (
                <p style={{ padding: '12px 0' }}>
                  Hiện không có đơn nào chờ điều phối.
                </p>
              ) : (
                waitingOrders.map((order) => (
                  <label
                    key={order.id}
                    className={`dispatch-order ${String(selectedOrderId) === String(order.id) ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="dispatch-order"
                      value={order.id}
                      checked={String(selectedOrderId) === String(order.id)}
                      onChange={(e) => setSelectedOrderId(e.target.value)}
                    />
                    <div>
                      <strong>{order.trackingNumber}</strong>
                      <span>
                        {order.receiverName} · {order.receiverAddress}
                      </span>
                    </div>
                    <div>
                      <small>{order.serviceType}</small>
                      <strong>
                        {Number(order.codAmount).toLocaleString('vi-VN')} ₫ COD
                      </strong>
                    </div>
                    <StatusBadge status={order.currentStatus} />
                  </label>
                ))
              )}
            </div>
          </article>

          <article className="panel dispatch-assign-panel">
            <div className="panel-heading">
              <div>
                <h3>Phân công shipper</h3>
                <p>Gán trực tiếp vào hệ thống</p>
              </div>
            </div>
            <label className="assign-field">
              <span>Đơn đã chọn</span>
              <strong>
                {selectedOrder?.trackingNumber || 'Chưa chọn đơn'}
              </strong>
            </label>
            <label className="assign-field">
              <span>Chọn shipper</span>
              <select
                value={selectedShipperId}
                onChange={(e) => setSelectedShipperId(e.target.value)}
              >
                <option value="">Chọn shipper</option>
                {availableShippers.map((shipper) => (
                  <option key={shipper.id} value={shipper.id}>
                    {shipper.shipperCode} - {shipper.fullName} (
                    {shipperStatusLabels[shipper.workingStatus] ||
                      shipper.workingStatus}{' '}
                    · {shipper.activeOrders} đơn)
                  </option>
                ))}
              </select>
            </label>
            {message && (
              <p
                className={`assign-message ${message.startsWith('Đã') ? 'success' : ''}`}
              >
                {message}
              </p>
            )}
            <button
              className="primary-button assign-button"
              type="button"
              disabled={assigning || !canAssign}
              onClick={assignOrder}
            >
              {assigning ? 'Đang phân công...' : 'Phân đơn'}
            </button>
          </article>

          <article className="panel dispatch-shippers-panel">
            <div className="panel-heading">
              <div>
                <h3>Shipper đang hoạt động</h3>
                <p>Theo dõi số đơn hiện tại</p>
              </div>
              <button
                className="text-button"
                type="button"
                onClick={onViewShippers}
              >
                Xem tất cả →
              </button>
            </div>
            <div className="shipper-capacity-list">
              {shippers.length === 0 ? (
                <p>Chưa có shipper nào.</p>
              ) : (
                shippers.map((shipper) => {
                  const capacity = 12
                  const percent = Math.min(
                    Math.round((shipper.activeOrders / capacity) * 100),
                    100,
                  )
                  const stateClass =
                    shipper.workingStatus === 'AVAILABLE'
                      ? 'ready'
                      : shipper.workingStatus === 'SUSPENDED'
                        ? 'full'
                        : 'busy'
                  return (
                    <div key={shipper.id} className="shipper-capacity">
                      <div className="shipper-avatar">
                        {shipper.fullName
                          .split(' ')
                          .slice(-2)
                          .map((word) => word[0])
                          .join('')
                          .toUpperCase()}
                      </div>
                      <div className="shipper-info">
                        <strong>{shipper.fullName}</strong>
                        <span>
                          {shipper.shipperCode} ·{' '}
                          {shipper.vehicleType || 'Xe máy'}
                        </span>
                        <div className="capacity-track">
                          <i style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                      <div className="capacity-value">
                        <strong>
                          {shipper.activeOrders}/{capacity}
                        </strong>
                        <span className={`shipper-state state-${stateClass}`}>
                          {shipperStatusLabels[shipper.workingStatus] ||
                            shipper.workingStatus}
                        </span>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </article>
        </div>
      )}
    </section>
  )
}

export default DispatchPage
