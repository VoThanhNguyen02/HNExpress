import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { apiRequest } from '../services/apiClient.js'
import useAutoRefresh from '../hooks/useAutoRefresh.js'
import ConfirmModal from '../components/ConfirmModal.jsx'

const statusOptions = [
  { value: 'AVAILABLE', label: 'Sẵn sàng' },
  { value: 'BUSY', label: 'Đang giao' },
  { value: 'OFFLINE', label: 'Ngoại tuyến' },
  { value: 'SUSPENDED', label: 'Tạm khóa' },
]

const defaultShipperAppUrl =
  import.meta.env.VITE_SHIPPER_APP_URL || 'http://localhost:5174'
const SHIPPER_APP_URL_KEY = 'hnx_shipper_app_url'

export default function ShippersPage() {
  const [shippers, setShippers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [keyword, setKeyword] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [qrState, setQrState] = useState(null)
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [appBaseUrl, setAppBaseUrl] = useState(
    () => localStorage.getItem(SHIPPER_APP_URL_KEY) || defaultShipperAppUrl,
  )
  const [copied, setCopied] = useState(false)
  const [confirmResetId, setConfirmResetId] = useState(null)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    vehicleType: 'Xe máy',
    licensePlate: '',
    workingStatus: 'AVAILABLE',
  })

  async function loadShippers({ silent = false } = {}) {
    if (!silent) setError('')
    try {
      const data = await apiRequest('/api/shippers')
      setShippers(data)
    } catch (err) {
      if (!silent) setError(err.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadShippers()
  }, [])

  useAutoRefresh(() => loadShippers({ silent: true }), {
    topics: ['shippers', 'orders'],
    fallbackMs: 30000,
    enabled: !saving && !showForm && !qrState,
  })

  useEffect(() => {
    if (!qrState?.targetPath) {
      setQrDataUrl('')
      return
    }
    const base = appBaseUrl.trim().replace(/\/+$/, '')
    const fullUrl = `${base}${qrState.targetPath}`
    QRCode.toDataURL(fullUrl, { width: 280, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''))
  }, [qrState, appBaseUrl])

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    if (!q) return shippers
    return shippers.filter(
      (s) =>
        s.shipperCode.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q) ||
        (s.phone || '').includes(q) ||
        (s.licensePlate || '').toLowerCase().includes(q),
    )
  }, [shippers, keyword])

  async function handleCreate(event) {
    event.preventDefault()
    if (saving) return
    setError('')
    setSaving(true)
    try {
      await apiRequest('/api/shippers', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      setForm({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        vehicleType: 'Xe máy',
        licensePlate: '',
        workingStatus: 'AVAILABLE',
      })
      setShowForm(false)
      await loadShippers()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusChange(id, workingStatus) {
    setError('')
    try {
      await apiRequest(`/api/shippers/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ workingStatus }),
      })
      await loadShippers()
    } catch (err) {
      setError(err.message)
    }
  }

  function handleAppUrlChange(value) {
    setAppBaseUrl(value)
    try {
      localStorage.setItem(SHIPPER_APP_URL_KEY, value)
    } catch {
      // ignore storage errors
    }
  }

  function handleOpenLoginQr(shipper) {
    setError('')
    setCopied(false)
    const emailQuery = shipper.email
      ? `/?email=${encodeURIComponent(shipper.email)}`
      : '/'
    setQrState({
      mode: 'login',
      shipperId: shipper.id,
      shipperCode: shipper.shipperCode,
      fullName: shipper.fullName,
      email: shipper.email || '',
      targetPath: emailQuery,
    })
  }

  async function handleGenerateQr(shipperId, requireConfirm = false) {
    if (requireConfirm) {
      setConfirmResetId(shipperId)
      return
    }
    setError('')
    setCopied(false)
    try {
      const result = await apiRequest(
        `/api/shippers/${shipperId}/activation-qr`,
        {
          method: 'POST',
        },
      )
      setQrState({
        ...result,
        mode: 'activate',
        shipperId,
        targetPath: result.activationPath,
      })
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleCopyLink() {
    if (!qrState?.targetPath) return
    const fullUrl = `${appBaseUrl.trim().replace(/\/+$/, '')}${qrState.targetPath}`
    try {
      await navigator.clipboard.writeText(fullUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Không sao chép được link, cậu chọn và copy thủ công nhé.')
    }
  }

  const countBy = (status) =>
    shippers.filter((s) => s.workingStatus === status).length

  const fullQrUrl = qrState
    ? `${appBaseUrl.trim().replace(/\/+$/, '')}${qrState.targetPath}`
    : ''

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>Quản lý shipper</h2>
          <p>Quản lý tài khoản giao hàng và trạng thái hoạt động</p>
        </div>
        <button
          className="primary-button"
          type="button"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? 'Đóng form' : '+ Thêm shipper'}
        </button>
      </div>

      {error && <p role="alert">{error}</p>}

      {showForm && (
        <article className="panel" style={{ marginBottom: 16 }}>
          <h3>Thêm shipper mới</h3>
          <form onSubmit={handleCreate} className="detail-form">
            <div className="order-detail-grid">
              <input
                placeholder="Họ và tên *"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
              <input
                type="email"
                placeholder="Email đăng nhập *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
              <input
                type="tel"
                placeholder="Số điện thoại (10 số) *"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
              <input
                type="password"
                placeholder="Mật khẩu ban đầu (>= 8 ký tự) *"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
              <input
                placeholder="Phương tiện (vd: Xe máy)"
                value={form.vehicleType}
                onChange={(e) =>
                  setForm({ ...form, vehicleType: e.target.value })
                }
              />
              <input
                placeholder="Biển số xe (vd: 59X1-12345)"
                value={form.licensePlate}
                onChange={(e) =>
                  setForm({ ...form, licensePlate: e.target.value })
                }
              />
            </div>
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Đang tạo...' : 'Tạo tài khoản shipper'}
            </button>
          </form>
        </article>
      )}

      <div className="order-tabs">
        <div className="order-tab order-tab--active">
          <span>Tổng shipper</span>
          <strong>{shippers.length}</strong>
        </div>
        <div className="order-tab">
          <span>Sẵn sàng</span>
          <strong>{countBy('AVAILABLE')}</strong>
        </div>
        <div className="order-tab">
          <span>Đang giao</span>
          <strong>{countBy('BUSY')}</strong>
        </div>
        <div className="order-tab">
          <span>Ngoại tuyến</span>
          <strong>{countBy('OFFLINE')}</strong>
        </div>
      </div>

      <article className="orders-panel">
        <div className="order-filters">
          <label className="filter-field filter-field--search">
            <span>Tìm kiếm</span>
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm mã, tên, SĐT hoặc biển số"
            />
          </label>
        </div>

        <div className="orders-table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Mã shipper</th>
                <th>Họ và tên</th>
                <th>Số điện thoại</th>
                <th>Phương tiện</th>
                <th>Biển số</th>
                <th>Đơn đang giữ</th>
                <th>Đã hoàn thành</th>
                <th>Trạng thái</th>
                <th>Kích hoạt</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong className="tracking-code">{s.shipperCode}</strong>
                  </td>
                  <td>{s.fullName}</td>
                  <td>{s.phone || '-'}</td>
                  <td>{s.vehicleType || '-'}</td>
                  <td>{s.licensePlate || '-'}</td>
                  <td>{s.activeOrders}</td>
                  <td>{s.completedOrders}</td>
                  <td>
                    <select
                      value={s.workingStatus}
                      onChange={(e) => handleStatusChange(s.id, e.target.value)}
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={
                        s.hasActivated ? 'secondary-button' : 'primary-button'
                      }
                      onClick={() =>
                        s.hasActivated
                          ? handleOpenLoginQr(s)
                          : handleGenerateQr(s.id)
                      }
                    >
                      {s.hasActivated ? 'QR đăng nhập' : 'QR kích hoạt'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && (
            <div className="empty-orders">
              <h3>Chưa có shipper nào</h3>
              <p>Bấm “+ Thêm shipper” để tạo tài khoản shipper đầu tiên.</p>
            </div>
          )}
        </div>
      </article>

      {qrState && (
        <div
          className="shipment-modal-overlay"
          onClick={() => setQrState(null)}
        >
          <div
            className="shipment-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ textAlign: 'center', maxWidth: 420 }}
          >
            <h3>
              {qrState.mode === 'login'
                ? 'QR mở App & Đăng nhập'
                : 'QR kích hoạt Shipper'}
            </h3>
            <p style={{ margin: '4px 0 8px', color: '#475569' }}>
              <strong>{qrState.shipperCode}</strong> · {qrState.fullName}
            </p>
            {qrState.mode === 'login' ? (
              <p style={{ fontSize: 12, color: '#0f766e', margin: '0 0 10px' }}>
                Tài khoản đã kích hoạt rồi — quét mã này để mở thẳng màn Đăng
                nhập (điền sẵn email, không cần đặt lại mật khẩu).
              </p>
            ) : (
              <p style={{ fontSize: 12, color: '#dc2626', margin: '0 0 10px' }}>
                Mã dùng đúng 1 lần — shipper đặt mật khẩu xong sẽ tự hết hạn
                (tối đa 24h).
              </p>
            )}

            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt={
                  qrState.mode === 'login'
                    ? 'QR đăng nhập tài khoản shipper'
                    : 'QR kích hoạt tài khoản shipper'
                }
                style={{
                  width: 240,
                  height: 240,
                  margin: '0 auto 10px',
                  display: 'block',
                  borderRadius: 12,
                  border: '1px solid #e2e8f0',
                }}
              />
            )}

            <label
              className="filter-field"
              style={{ textAlign: 'left', marginBottom: 8 }}
            >
              <span>Địa chỉ App Shipper</span>
              <input
                value={appBaseUrl}
                onChange={(e) => handleAppUrlChange(e.target.value)}
                placeholder="https://...trycloudflare.com hoặc http://IP:5174"
              />
            </label>

            <input
              readOnly
              value={fullQrUrl}
              style={{
                width: '100%',
                fontSize: 11,
                padding: 6,
                marginBottom: 10,
                borderRadius: 6,
                border: '1px solid #cbd5e1',
              }}
            />

            {qrState.mode === 'activate' && qrState.expiresAtUtc && (
              <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 12px' }}>
                Hết hạn lúc:{' '}
                {new Date(
                  qrState.expiresAtUtc.endsWith('Z')
                    ? qrState.expiresAtUtc
                    : `${qrState.expiresAtUtc}Z`,
                ).toLocaleString('vi-VN')}
              </p>
            )}

            <div
              style={{
                display: 'flex',
                gap: 8,
                justifyContent: 'center',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="secondary-button"
                onClick={handleCopyLink}
              >
                {copied ? 'Đã copy!' : 'Copy link'}
              </button>
              <button
                type="button"
                className={
                  qrState.mode === 'login'
                    ? 'secondary-button'
                    : 'primary-button'
                }
                onClick={() =>
                  handleGenerateQr(qrState.shipperId, qrState.mode === 'login')
                }
              >
                {qrState.mode === 'login'
                  ? 'Cấp lại QR đặt MK'
                  : 'Cấp lại mã mới'}
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setQrState(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmResetId)}
        title="Cấp lại QR đặt mật khẩu?"
        message="Shipper này đã kích hoạt rồi. Cấp mã mới sẽ yêu cầu shipper đặt lại mật khẩu khi quét."
        confirmText="Cấp mã mới"
        onCancel={() => setConfirmResetId(null)}
        onConfirm={() => {
          const id = confirmResetId
          setConfirmResetId(null)
          if (id) handleGenerateQr(id, false)
        }}
      />
    </section>
  )
}
