import { useEffect, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'
import StatusBadge from '../components/StatusBadge.jsx'
import WaybillPrintModal from '../components/WaybillPrintModal.jsx'
import useAutoRefresh from '../hooks/useAutoRefresh.js'

const statusOptions = [
  { value: 'WAITING_PICKUP', label: 'Chờ lấy hàng' },
  { value: 'PICKED_UP', label: 'Đã lấy hàng' },
  { value: 'AT_ORIGIN_WAREHOUSE', label: 'Nhập kho nguồn' },
  { value: 'IN_TRANSIT', label: 'Đang trung chuyển' },
  { value: 'AT_DESTINATION_WAREHOUSE', label: 'Tới kho đích' },
  { value: 'OUT_FOR_DELIVERY', label: 'Đang giao' },
  { value: 'DELIVERED', label: 'Giao thành công' },
  { value: 'DELIVERY_FAILED', label: 'Giao thất bại' },
  { value: 'RETURNING', label: 'Đang hoàn hàng' },
  { value: 'RETURNED', label: 'Đã hoàn hàng' },
  { value: 'CANCELLED', label: 'Đã hủy' },
]

const terminalStatuses = ['DELIVERED', 'RETURNED', 'CANCELLED']

function formatUtc(value) {
  if (!value) return '-'
  return new Date(value.endsWith('Z') ? value : `${value}Z`).toLocaleString(
    'vi-VN',
  )
}

export default function OrderDetailPage({ orderId, user, onBack }) {
  const [data, setData] = useState(null)
  const [shippers, setShippers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [newStatus, setNewStatus] = useState('WAITING_PICKUP')
  const [location, setLocation] = useState('')
  const [note, setNote] = useState('')
  const [selectedShipperId, setSelectedShipperId] = useState('')
  const [saving, setSaving] = useState(false)
  const [showPrint, setShowPrint] = useState(false)
  const [zoomImage, setZoomImage] = useState(null)

  const roles = user?.roles || []
  const isStaff = roles.some((r) =>
    ['ADMIN', 'DISPATCHER', 'WAREHOUSE_STAFF'].includes(r),
  )
  const canAssignShipper = roles.some((r) =>
    ['ADMIN', 'DISPATCHER'].includes(r),
  )

  async function loadDetail({ silent = false } = {}) {
    if (!silent) setError('')
    try {
      const result = await apiRequest(`/api/orders/${orderId}`)
      setData(result)
      if (canAssignShipper) {
        const list = await apiRequest('/api/shippers')
        setShippers(list)
      }
    } catch (err) {
      if (!silent) setError(err.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadDetail()
  }, [orderId])

  useAutoRefresh(() => loadDetail({ silent: true }), {
    topics: ['orders', 'shippers'],
    fallbackMs: 30000,
    enabled: !saving && !showPrint,
  })

  async function handleUpdateStatus(event) {
    event.preventDefault()
    if (saving) return
    setActionError('')
    setSaving(true)
    try {
      await apiRequest(`/api/orders/${orderId}/status`, {
        method: 'POST',
        body: JSON.stringify({
          newStatus,
          location: location.trim(),
          note: note.trim(),
        }),
      })
      setLocation('')
      setNote('')
      await loadDetail()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleAssignShipper(event) {
    event.preventDefault()
    if (saving || !selectedShipperId) return
    setActionError('')
    setSaving(true)
    try {
      await apiRequest(`/api/orders/${orderId}/assign-shipper`, {
        method: 'POST',
        body: JSON.stringify({ shipperId: Number(selectedShipperId) }),
      })
      setSelectedShipperId('')
      await loadDetail()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p role="status">Đang tải chi tiết đơn hàng...</p>
  if (error) return <p role="alert">{error}</p>
  if (!data?.order) return null

  const { order, assignedShipper } = data
  const isFinished = terminalStatuses.includes(order.currentStatus)

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>Chi tiết đơn hàng</h2>
          <p>
            <strong className="tracking-code">{order.trackingNumber}</strong>{' '}
            <StatusBadge status={order.currentStatus} />
          </p>
        </div>
        <div className="user-actions">
          <button
            className="primary-button"
            type="button"
            onClick={() => setShowPrint(true)}
          >
            In tem QR
          </button>
          <button className="secondary-button" type="button" onClick={onBack}>
            Quay lại danh sách
          </button>
        </div>
      </div>

      <div className="order-detail-grid">
        <article className="panel">
          <h3>Thông tin vận đơn</h3>
          <p>
            <strong>Mã đơn shop:</strong> {order.shopOrderCode || '-'}
          </p>
          <p>
            <strong>Người gửi:</strong> {order.senderName} ({order.senderPhone})
          </p>
          <p>
            <strong>Địa chỉ gửi:</strong> {order.senderAddress}
          </p>
          <p>
            <strong>Người nhận:</strong> {order.receiverName} (
            {order.receiverPhone})
          </p>
          <p>
            <strong>Địa chỉ nhận:</strong> {order.receiverAddress}
          </p>
          <p>
            <strong>Dịch vụ:</strong> {order.serviceType} ·{' '}
            <strong>Khối lượng:</strong> {Number(order.totalWeight)} kg
          </p>
          <p>
            <strong>Cước phí:</strong>{' '}
            {Number(order.shippingFee).toLocaleString('vi-VN')} ₫ ·{' '}
            <strong>COD:</strong>{' '}
            {Number(order.codAmount).toLocaleString('vi-VN')} ₫
          </p>
          <p>
            <strong>Ghi chú:</strong> {order.note || '-'}
          </p>
        </article>

        <article className="panel">
          <h3>Shipper phụ trách</h3>
          {assignedShipper ? (
            <>
              <p>
                <strong>Tên shipper:</strong> {assignedShipper.fullName}
              </p>
              <p>
                <strong>Mã shipper:</strong> {assignedShipper.shipperCode}
              </p>
              <p>
                <strong>SĐT liên hệ:</strong> {assignedShipper.phone || '-'}
              </p>
              <p>
                <strong>Phương tiện:</strong>{' '}
                {assignedShipper.vehicleType || '-'}
              </p>
              <p>
                <strong>Trạng thái giao việc:</strong>{' '}
                {assignedShipper.assignmentStatus}
              </p>
              <p>
                <strong>Phân công lúc:</strong>{' '}
                {formatUtc(assignedShipper.assignedAtUtc)}
              </p>
            </>
          ) : (
            <p>Chưa phân công shipper cho đơn này.</p>
          )}
        </article>
      </div>

      {isStaff && !isFinished && (
        <div className="order-detail-grid">
          <article className="panel">
            <h3>Cập nhật trạng thái</h3>
            <form onSubmit={handleUpdateStatus} className="detail-form">
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bưu cục / vị trí (tùy chọn)"
              />
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú cập nhật (tùy chọn)"
              />
              <button
                className="primary-button"
                type="submit"
                disabled={saving}
              >
                Cập nhật trạng thái
              </button>
            </form>
          </article>

          {canAssignShipper && (
            <article className="panel">
              <h3>Phân công shipper</h3>
              <form onSubmit={handleAssignShipper} className="detail-form">
                <select
                  value={selectedShipperId}
                  onChange={(e) => setSelectedShipperId(e.target.value)}
                  required
                >
                  <option value="">-- Chọn shipper --</option>
                  {shippers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shipperCode} - {s.fullName} ({s.workingStatus})
                    </option>
                  ))}
                </select>
                <button
                  className="primary-button"
                  type="submit"
                  disabled={saving || shippers.length === 0}
                >
                  Phân công
                </button>
                {shippers.length === 0 && (
                  <small>
                    Chưa có shipper nào trong bảng shipper_profiles.
                  </small>
                )}
              </form>
            </article>
          )}
        </div>
      )}

      {actionError && <p role="alert">{actionError}</p>}

      {data.deliveryAttempts && data.deliveryAttempts.length > 0 && (
        <article className="panel" style={{ marginBottom: 16 }}>
          <h3>Bằng chứng giao hàng (POD) &amp; Lịch sử giao</h3>
          <div className="pod-admin-list">
            {data.deliveryAttempts.map((attempt) => (
              <div key={attempt.id} className="pod-admin-card">
                <div className="timeline-meta">
                  <strong>
                    Lần giao {attempt.attemptNumber} · {attempt.shipperCode} — {attempt.shipperName}
                  </strong>
                  <span
                    className={`status-badge ${attempt.result === 'DELIVERED' ? 'status-DELIVERED' : 'status-DELIVERY_FAILED'}`}
                  >
                    {attempt.result === 'DELIVERED' ? 'Giao thành công' : 'Giao thất bại'}
                  </span>
                </div>
                <div className="pod-admin-meta">
                  <span>{formatUtc(attempt.attemptedAtUtc)}</span>
                  {attempt.latitude != null && attempt.longitude != null && (
                    <a
                      href={`https://www.google.com/maps?q=${attempt.latitude},${attempt.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="pod-map-link"
                    >
                      📍 Xem vị trí GPS ({Number(attempt.latitude).toFixed(5)}, {Number(attempt.longitude).toFixed(5)})
                    </a>
                  )}
                </div>
                {attempt.failureReason && (
                  <p style={{ margin: '6px 0 0', color: '#b91c1c', fontSize: 13 }}>
                    <strong>Lý do thất bại:</strong> {attempt.failureReason}
                  </p>
                )}
                {(attempt.proofImageUrl || attempt.signatureUrl) && (
                  <div className="pod-admin-media">
                    {attempt.proofImageUrl && (
                      <figure className="pod-media-box">
                        <figcaption>Ảnh chụp kiện hàng</figcaption>
                        <img
                          src={attempt.proofImageUrl}
                          alt={`Ảnh giao hàng lần ${attempt.attemptNumber}`}
                          onClick={() => setZoomImage(attempt.proofImageUrl)}
                        />
                      </figure>
                    )}
                    {attempt.signatureUrl && (
                      <figure className="pod-media-box">
                        <figcaption>Chữ ký người nhận</figcaption>
                        <img
                          src={attempt.signatureUrl}
                          alt={`Chữ ký lần ${attempt.attemptNumber}`}
                          className="is-signature"
                          onClick={() => setZoomImage(attempt.signatureUrl)}
                        />
                      </figure>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </article>
      )}

      {data.routes && data.routes.length > 0 && (
        <article className="panel" style={{ marginBottom: 16 }}>
          <h3>Tuyến trung chuyển qua kho</h3>
          <ul className="order-timeline">
            {data.routes.map((route) => (
              <li key={route.id}>
                <div className="timeline-meta">
                  <strong>
                    Chặng {route.sequenceNumber}: {route.warehouseCode} —{' '}
                    {route.warehouseName}
                  </strong>
                  <span
                    className={`status-badge ${route.routeStatus === 'ARRIVED' ? 'status-AT_ORIGIN_WAREHOUSE' : 'status-IN_TRANSIT'}`}
                  >
                    {route.routeStatus === 'ARRIVED'
                      ? 'Đang tại kho'
                      : 'Đã rời kho'}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  Nhập kho: {formatUtc(route.arrivedAtUtc)}
                  {route.departedAtUtc &&
                    ` · Xuất kho: ${formatUtc(route.departedAtUtc)}`}
                </div>
              </li>
            ))}
          </ul>
        </article>
      )}

      <article className="panel">
        <h3>Hành trình đơn hàng</h3>
        <ul className="order-timeline">
          {order.statusHistory.map((item) => (
            <li key={item.id}>
              <div className="timeline-meta">
                <strong>{formatUtc(item.createdAtUtc)}</strong>
                <StatusBadge status={item.newStatus} />
              </div>
              {item.location && <div>Vị trí: {item.location}</div>}
              {item.note && <div>{item.note}</div>}
            </li>
          ))}
        </ul>
      </article>
      {showPrint && (
        <WaybillPrintModal order={order} onClose={() => setShowPrint(false)} />
      )}
      {zoomImage && (
        <div
          className="account-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomImage(null)}
        >
          <img src={zoomImage} alt="Xem phóng to" className="pod-zoom-img" />
        </div>
      )}
    </section>
  )
}
