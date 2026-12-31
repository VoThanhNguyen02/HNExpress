import { useEffect, useState } from 'react'
import hnExpressLogo from '../assets/hn-express-logo.png'
import StatusBadge from '../components/StatusBadge.jsx'
import { API_URL } from '../services/apiClient.js'

const JOURNEY_STEPS = [
  { key: 'CREATED', label: 'Mới tạo' },
  { key: 'WAITING_PICKUP', label: 'Chờ lấy' },
  { key: 'PICKED_UP', label: 'Đã lấy' },
  { key: 'IN_TRANSIT', label: 'Trung chuyển' },
  { key: 'OUT_FOR_DELIVERY', label: 'Đang giao' },
  { key: 'DELIVERED', label: 'Đã giao' },
]

function getStepIndex(status) {
  if (status === 'CREATED') return 0
  if (status === 'WAITING_PICKUP') return 1
  if (status === 'PICKED_UP') return 2
  if (['AT_ORIGIN_WAREHOUSE', 'IN_TRANSIT', 'AT_DESTINATION_WAREHOUSE'].includes(status)) return 3
  if (['OUT_FOR_DELIVERY', 'DELIVERY_FAILED'].includes(status)) return 4
  if (status === 'DELIVERED') return 5
  return -1
}

function formatUtc(value) {
  if (!value) return '-'
  return new Date(value.endsWith('Z') ? value : `${value}Z`).toLocaleString('vi-VN')
}

export default function TrackingPage({ onBackToLogin }) {
  const [trackingCode, setTrackingCode] = useState(
    () => new URLSearchParams(window.location.search).get('track') || '',
  )
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function lookup(code) {
    const cleaned = code.trim().toUpperCase()
    if (!cleaned) {
      setError('Vui lòng nhập mã vận đơn.')
      return
    }
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const response = await fetch(
        `${API_URL}/api/tracking/${encodeURIComponent(cleaned)}`,
      )
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('Bạn tra cứu quá nhanh, vui lòng thử lại sau 1 phút.')
        }
        throw new Error(data?.message || 'Không tìm thấy vận đơn.')
      }
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('track')
    if (initial) lookup(initial)
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    lookup(trackingCode)
  }

  const activeStep = result ? getStepIndex(result.currentStatus) : -1

  return (
    <main className="tracking-shell">
      <header className="tracking-topbar">
        <div className="tracking-brand">
          <div className="tracking-brand-logo">
            <img src={hnExpressLogo} alt="HN Express" />
          </div>
          <span>Tra cứu vận đơn</span>
        </div>
        <button type="button" className="secondary-button" onClick={onBackToLogin}>
          ← Đăng nhập
        </button>
      </header>

      <section className="tracking-hero">
        <h1>Theo dõi hành trình đơn hàng</h1>
        <p>Nhập mã vận đơn HNExpress (ví dụ: HNX26122157F0FE) để xem tiến trình mới nhất.</p>
        <form onSubmit={handleSubmit} className="tracking-search-form">
          <input
            value={trackingCode}
            onChange={(e) => setTrackingCode(e.target.value)}
            placeholder="Nhập mã vận đơn HNX..."
            aria-label="Mã vận đơn"
          />
          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? 'Đang tìm...' : 'Tra cứu'}
          </button>
        </form>
      </section>

      <div className="tracking-body">
        {error && <p className="login-error" role="alert">{error}</p>}

        {result && (
          <>
            <article className="panel tracking-summary-card">
              <div className="tracking-summary-head">
                <div>
                  <div className="tracking-label">Mã vận đơn</div>
                  <strong className="tracking-hero-code">{result.trackingNumber}</strong>
                </div>
                <StatusBadge status={result.currentStatus} />
              </div>

              {activeStep >= 0 && (
                <ul className="tracking-stepper">
                  {JOURNEY_STEPS.map((step, index) => {
                    const isCompleted =
                      index < activeStep || result.currentStatus === 'DELIVERED'
                    const isCurrent =
                      index === activeStep && result.currentStatus !== 'DELIVERED'
                    return (
                      <li
                        key={step.key}
                        className={
                          isCompleted
                            ? 'done'
                            : isCurrent
                              ? 'active'
                              : ''
                        }
                      >
                        <b>{isCompleted ? '✓' : index + 1}</b>
                        <span>{step.label}</span>
                      </li>
                    )
                  })}
                </ul>
              )}

              <div className="order-detail-grid tracking-meta-grid">
                <div>
                  <p><strong>Người gửi:</strong> {result.senderName} ({result.senderPhone})</p>
                  <p><strong>Người nhận:</strong> {result.receiverName} ({result.receiverPhone})</p>
                  <p><strong>Địa chỉ nhận:</strong> {result.receiverAddress}</p>
                </div>
                <div>
                  <p><strong>Hàng hóa:</strong> {result.itemSummary} ({Number(result.totalWeight)} kg)</p>
                  <p><strong>Dịch vụ:</strong> {({ STANDARD: 'Tiêu chuẩn', EXPRESS: 'Nhanh', SAME_DAY: 'Hỏa tốc trong ngày' })[result.serviceType] || result.serviceType}</p>
                  <p><strong>Số lần giao:</strong> {result.attemptCount}/3</p>
                </div>
              </div>
            </article>

            <div className="order-detail-grid">
              <article className="panel">
                <h3>Shipper phụ trách</h3>
                {result.assignedShipper ? (
                  <>
                    <p><strong>Họ tên:</strong> {result.assignedShipper.fullName}</p>
                    <p><strong>Mã shipper:</strong> {result.assignedShipper.shipperCode}</p>
                    <p><strong>SĐT liên hệ:</strong> {result.assignedShipper.phone || '-'}</p>
                    <p><strong>Phương tiện:</strong> {result.assignedShipper.vehicleType || '-'}</p>
                  </>
                ) : (
                  <p style={{ color: '#64748b' }}>Đơn hàng chưa phân công shipper.</p>
                )}
              </article>

              <article className="panel">
                <h3>Chặng qua bưu cục / kho</h3>
                {result.routes && result.routes.length > 0 ? (
                  <ul className="order-timeline">
                    {result.routes.map((route) => (
                      <li key={route.sequenceNumber}>
                        <strong>
                          Chặng {route.sequenceNumber}: {route.warehouseCode} — {route.warehouseName}
                        </strong>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          Nhập: {formatUtc(route.arrivedAtUtc)}
                          {route.departedAtUtc && ` · Xuất: ${formatUtc(route.departedAtUtc)}`}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ color: '#64748b' }}>Đơn chưa qua chặng kho trung chuyển.</p>
                )}
              </article>
            </div>

            <article className="panel">
              <h3>Chi tiết hành trình</h3>
              <ul className="order-timeline">
                {result.timeline.map((item) => (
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
          </>
        )}
      </div>
    </main>
  )
}
