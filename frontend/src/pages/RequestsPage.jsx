import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'
import useAutoRefresh from '../hooks/useAutoRefresh.js'
import { useI18n } from '../i18n/I18nContext.jsx'

const REQUEST_TYPES = [
  { value: 'EXPEDITE', vi: 'Giục giao hàng', en: 'Expedite delivery' },
  { value: 'CHANGE_PHONE', vi: 'Đổi SĐT người nhận', en: 'Change receiver phone' },
  { value: 'CHANGE_ADDRESS', vi: 'Đổi địa chỉ giao', en: 'Change delivery address' },
  { value: 'RETURN_REQUEST', vi: 'Đăng ký chuyển hoàn', en: 'Request return' },
  { value: 'CLAIM', vi: 'Khiếu nại / Đền bù', en: 'Claim / Damage' },
]

const STATUS_META = {
  OPEN: { vi: 'Mới gửi', en: 'Open', bg: '#fef3c7', color: '#b45309' },
  IN_PROGRESS: { vi: 'Đang xử lý', en: 'In progress', bg: '#dbeafe', color: '#1d4ed8' },
  RESOLVED: { vi: 'Đã xử lý', en: 'Resolved', bg: '#dcfce7', color: '#15803d' },
  REJECTED: { vi: 'Từ chối', en: 'Rejected', bg: '#fee2e2', color: '#b91c1c' },
}

export default function RequestsPage({ user }) {
  const { lang } = useI18n()
  const isEn = lang === 'en'
  const isStaff = (user?.roles || []).some((r) =>
    ['ADMIN', 'DISPATCHER', 'WAREHOUSE_STAFF'].includes(r),
  )

  const [tickets, setTickets] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    trackingNumber: '',
    requestType: 'EXPEDITE',
    title: '',
    description: '',
  })
  const [handling, setHandling] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [replyStatus, setReplyStatus] = useState('RESOLVED')

  const loadTickets = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true)
        setError('')
      }
      try {
        const qs = statusFilter === 'all' ? '' : `?status=${statusFilter}`
        const rows = await apiRequest(`/api/requests${qs}`)
        setTickets(rows)
      } catch (err) {
        if (!silent) setError(err.message)
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [statusFilter],
  )

  useEffect(() => {
    loadTickets()
  }, [loadTickets])

  useAutoRefresh(() => loadTickets({ silent: true }), {
    topics: ['requests'],
    fallbackMs: 30000,
    enabled: !saving && !handling,
  })

  async function handleCreate(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await apiRequest('/api/requests', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      setForm({
        trackingNumber: '',
        requestType: 'EXPEDITE',
        title: '',
        description: '',
      })
      setShowCreate(false)
      setNotice(isEn ? 'Request submitted!' : 'Đã gửi yêu cầu thành công!')
      await loadTickets()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleReplySubmit(event) {
    event.preventDefault()
    if (!handling || saving) return
    setSaving(true)
    setError('')
    try {
      await apiRequest(`/api/requests/${handling.id}/handle`, {
        method: 'POST',
        body: JSON.stringify({ status: replyStatus, staffReply: replyText }),
      })
      setHandling(null)
      setReplyText('')
      setNotice(isEn ? 'Ticket updated!' : 'Đã cập nhật phản hồi!')
      await loadTickets()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  function typeLabel(code) {
    const found = REQUEST_TYPES.find((t) => t.value === code)
    return found ? (isEn ? found.en : found.vi) : code
  }

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>{isEn ? 'Requests & Claims' : 'Yêu cầu & Khiếu nại'}</h2>
          <p>
            {isEn
              ? 'Submit shipment support requests and track responses live.'
              : 'Gửi yêu cầu hỗ trợ vận đơn và nhận phản hồi cập nhật trực tiếp.'}
          </p>
        </div>
        <button className="primary-button" type="button" onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? (isEn ? 'Close' : 'Đóng') : isEn ? '+ New Request' : '+ Gửi yêu cầu'}
        </button>
      </div>

      {error && <p className="login-error" role="alert">{error}</p>}
      {notice && (
        <p style={{ color: '#0f766e', background: '#f0fdfa', border: '1px solid #99f6e4', padding: '10px 14px', borderRadius: 10 }}>
          {notice}
        </p>
      )}

      {showCreate && (
        <article className="panel" style={{ marginBottom: 16 }}>
          <h3>{isEn ? 'Submit a new request' : 'Tạo yêu cầu mới'}</h3>
          <form onSubmit={handleCreate} className="detail-form">
            <div className="order-detail-grid">
              <label className="filter-field">
                <span>{isEn ? 'Tracking Number *' : 'Mã vận đơn *'}</span>
                <input
                  value={form.trackingNumber}
                  onChange={(e) => setForm({ ...form, trackingNumber: e.target.value })}
                  placeholder="HNX..."
                  required
                />
              </label>
              <label className="filter-field">
                <span>{isEn ? 'Request Type *' : 'Loại yêu cầu *'}</span>
                <select
                  value={form.requestType}
                  onChange={(e) => setForm({ ...form, requestType: e.target.value })}
                >
                  {REQUEST_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {isEn ? t.en : t.vi}
                    </option>
                  ))}
                </select>
              </label>
              <label className="filter-field" style={{ gridColumn: '1 / -1' }}>
                <span>{isEn ? 'Subject *' : 'Tiêu đề *'}</span>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={isEn ? 'Short summary...' : 'Tóm tắt ngắn gọn yêu cầu...'}
                  required
                />
              </label>
              <label className="filter-field" style={{ gridColumn: '1 / -1', alignItems: 'stretch' }}>
                <span>{isEn ? 'Details *' : 'Nội dung chi tiết *'}</span>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder={isEn ? 'Provide new phone, address, or issue details...' : 'Nhập SĐT mới, địa chỉ mới hoặc mô tả vấn đề...'}
                  required
                />
              </label>
            </div>
            <button className="primary-button" type="submit" disabled={saving} style={{ marginTop: 10 }}>
              {saving ? (isEn ? 'Submitting...' : 'Đang gửi...') : isEn ? 'Submit request' : 'Gửi yêu cầu'}
            </button>
          </form>
        </article>
      )}

      <div className="order-tabs">
        {['all', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'].map((st) => (
          <button
            key={st}
            type="button"
            className={`order-tab ${statusFilter === st ? 'order-tab--active' : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            <span>
              {st === 'all'
                ? isEn ? 'All' : 'Tất cả'
                : isEn ? STATUS_META[st].en : STATUS_META[st].vi}
            </span>
          </button>
        ))}
      </div>

      <article className="orders-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{isEn ? 'Tracking' : 'Mã vận đơn'}</th>
                <th>{isEn ? 'Type' : 'Loại'}</th>
                <th>{isEn ? 'Content' : 'Nội dung'}</th>
                {isStaff && <th>{isEn ? 'Sender' : 'Người gửi'}</th>}
                <th>{isEn ? 'Status' : 'Trạng thái'}</th>
                <th>{isEn ? 'Staff Reply' : 'Phản hồi'}</th>
                {isStaff && <th>{isEn ? 'Action' : 'Xử lý'}</th>}
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => {
                const meta = STATUS_META[t.status] || STATUS_META.OPEN
                return (
                  <tr key={t.id}>
                    <td><strong className="tracking-code">{t.trackingNumber}</strong></td>
                    <td>{typeLabel(t.requestType)}</td>
                    <td>
                      <strong>{t.title}</strong>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{t.description}</div>
                    </td>
                    {isStaff && <td>{t.createdByName}</td>}
                    <td>
                      <span
                        style={{
                          background: meta.bg,
                          color: meta.color,
                          padding: '4px 10px',
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {isEn ? meta.en : meta.vi}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: '#334155' }}>
                      {t.staffReply || '-'}
                      {t.handledByName && (
                        <div style={{ color: '#94a3b8' }}>({t.handledByName})</div>
                      )}
                    </td>
                    {isStaff && (
                      <td>
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => {
                            setHandling(t)
                            setReplyStatus(t.status === 'OPEN' ? 'IN_PROGRESS' : t.status)
                            setReplyText(t.staffReply || '')
                          }}
                        >
                          {isEn ? 'Reply' : 'Phản hồi'}
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!loading && tickets.length === 0 && (
            <div className="empty-orders">
              <h3>{isEn ? 'No requests yet' : 'Chưa có yêu cầu nào'}</h3>
              <p>{isEn ? 'All shipment tickets will appear here.' : 'Mọi yêu cầu hỗ trợ đơn hàng sẽ hiện tại đây.'}</p>
            </div>
          )}
        </div>
      </article>

      {handling && (
        <div className="shipment-modal-overlay" onClick={() => setHandling(null)}>
          <form
            className="shipment-modal"
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleReplySubmit}
          >
            <h3>{isEn ? 'Handle ticket' : 'Xử lý yêu cầu'} #{handling.id}</h3>
            <p style={{ fontSize: 13, color: '#475569' }}>
              <strong>{handling.trackingNumber}</strong> · {handling.title}
            </p>
            <label className="filter-field" style={{ marginBottom: 10 }}>
              <span>{isEn ? 'Status' : 'Trạng thái'}</span>
              <select value={replyStatus} onChange={(e) => setReplyStatus(e.target.value)}>
                {['OPEN', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'].map((st) => (
                  <option key={st} value={st}>
                    {isEn ? STATUS_META[st].en : STATUS_META[st].vi}
                  </option>
                ))}
              </select>
            </label>
            <label className="filter-field" style={{ marginBottom: 12 }}>
              <span>{isEn ? 'Reply message' : 'Nội dung phản hồi'}</span>
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={isEn ? 'Write update for shop...' : 'Nhập phản hồi cho shop...'}
                style={{ borderRadius: 10, border: '1px solid #cbd5e1', padding: 10, fontFamily: 'inherit' }}
              />
            </label>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="secondary-button" onClick={() => setHandling(null)}>
                {isEn ? 'Cancel' : 'Hủy'}
              </button>
              <button type="submit" className="primary-button" disabled={saving}>
                {saving ? (isEn ? 'Saving...' : 'Đang lưu...') : isEn ? 'Save reply' : 'Lưu phản hồi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
