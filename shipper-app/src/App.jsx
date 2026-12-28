import { useEffect, useMemo, useState } from 'react'
import { apiRequest, clearSession, getSession, saveSession } from './services/api.js'
import DeliverPodSheet from './components/DeliverPodSheet.jsx'

const STATUS_LABELS = {
  CREATED: 'Mới tạo',
  WAITING_PICKUP: 'Chờ lấy hàng',
  PICKED_UP: 'Đã lấy hàng',
  AT_ORIGIN_WAREHOUSE: 'Nhập kho nguồn',
  IN_TRANSIT: 'Đang trung chuyển',
  AT_DESTINATION_WAREHOUSE: 'Tới kho đích',
  OUT_FOR_DELIVERY: 'Đang giao',
  DELIVERED: 'Giao thành công',
  DELIVERY_FAILED: 'Giao thất bại',
  RETURNING: 'Đang hoàn hàng',
  RETURNED: 'Đã hoàn hàng',
  CANCELLED: 'Đã hủy',
}

const FAIL_REASONS = [
  'Khách không nghe máy',
  'Khách hẹn giao lại sau',
  'Sai địa chỉ / không tìm thấy nhà',
  'Khách từ chối nhận hàng',
]

function formatMoney(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} ₫`
}

function getLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ latitude: null, longitude: null })
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(7)),
          longitude: Number(pos.coords.longitude.toFixed(7)),
        }),
      () => resolve({ latitude: null, longitude: null }),
      { enableHighAccuracy: true, timeout: 4000 },
    )
  })
}

function LoginScreen({ onLogin, initialEmail = '', notice = '' }) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    try {
      const result = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const roles = result?.user?.roles || []
      if (!roles.includes('SHIPPER')) {
        throw new Error('Tài khoản này chưa có quyền SHIPPER. Vui lòng tạo tài khoản shipper trên trang Admin.')
      }
      saveSession(result)
      onLogin(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-shell">
      <div className="login-card">
        <div className="brand-mark">HNX</div>
        <h1>HNExpress Shipper</h1>
        <p className="muted">Ứng dụng dành cho nhân viên giao nhận</p>
        {notice && <p className="toast" style={{ marginBottom: 12 }}>{notice}</p>}

        <form onSubmit={handleSubmit} className="stack">
          <label className="field">
            <span>Email shipper</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="shipper@hnexpress.vn"
              required
            />
          </label>
          <label className="field">
            <span>Mật khẩu</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              required
            />
          </label>
          {error && <p className="alert">{error}</p>}
          <button className="btn btn-primary btn-lg" type="submit" disabled={loading}>
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </main>
  )
}

function ActivateScreen({ token, onActivated, onCancel }) {
  const [info, setInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    apiRequest(`/api/shipper/activate/${encodeURIComponent(token)}`)
      .then(setInfo)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [token])

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    if (newPassword.length < 8) {
      setError('Mật khẩu phải có ít nhất 8 ký tự.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Xác nhận mật khẩu không khớp.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const result = await apiRequest('/api/shipper/activate', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword, confirmPassword }),
      })
      onActivated(result.email, result.message)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login-shell">
      <div className="login-card">
        <div className="brand-mark">HNX</div>
        <h1>Kích hoạt Shipper</h1>
        {loading && <p className="muted">Đang kiểm tra mã QR...</p>}

        {!loading && error && !info && (
          <div className="stack">
            <p className="alert">{error}</p>
            <button type="button" className="btn btn-primary btn-lg" onClick={onCancel}>
              Về màn đăng nhập
            </button>
          </div>
        )}

        {!loading && info && (
          <form onSubmit={handleSubmit} className="stack">
            <p className="muted" style={{ marginBottom: 4 }}>
              <strong>{info.shipperCode}</strong> · {info.fullName}
              <br />
              {info.email}
            </p>
            <p className="tiny">
              Mã QR chỉ dùng đúng 1 lần. Đặt mật khẩu xong mã sẽ tự hết hạn.
            </p>
            <label className="field">
              <span>Mật khẩu mới (tối thiểu 8 ký tự)</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới"
                required
              />
            </label>
            <label className="field">
              <span>Xác nhận mật khẩu</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                required
              />
            </label>
            {error && <p className="alert">{error}</p>}
            <button className="btn btn-primary btn-lg" type="submit" disabled={submitting}>
              {submitting ? 'Đang kích hoạt...' : 'Kích hoạt tài khoản'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}

export default function App() {
  const [session, setSession] = useState(() => getSession())
  const [activationToken, setActivationToken] = useState(() =>
    new URLSearchParams(window.location.search).get('token'),
  )
  const [loginEmail, setLoginEmail] = useState('')
  const [loginNotice, setLoginNotice] = useState('')
  const [installPrompt, setInstallPrompt] = useState(null)

  useEffect(() => {
    const onBeforeInstall = (event) => {
      event.preventDefault()
      setInstallPrompt(event)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  }, [])

  async function handleInstallApp() {
    if (!installPrompt) return
    installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }
  const [profile, setProfile] = useState(null)
  const [orders, setOrders] = useState([])
  const [tab, setTab] = useState('tasks')
  const [orderFilter, setOrderFilter] = useState('active')
  const [loading, setLoading] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [failingOrder, setFailingOrder] = useState(null)
  const [deliveringOrder, setDeliveringOrder] = useState(null)
  const [failReason, setFailReason] = useState(FAIL_REASONS[0])
  const [customReason, setCustomReason] = useState('')

  useEffect(() => {
    const onUnauthorized = () => setSession(null)
    window.addEventListener('hnx-shipper:unauthorized', onUnauthorized)
    return () => window.removeEventListener('hnx-shipper:unauthorized', onUnauthorized)
  }, [])

  function showToast(message) {
    setToast(message)
    setTimeout(() => setToast(''), 2500)
  }

  async function refreshAll() {
    if (!session) return
    setLoading(true)
    setError('')
    try {
      const [me, list] = await Promise.all([
        apiRequest('/api/shipper/me'),
        apiRequest('/api/shipper/orders'),
      ])
      setProfile(me)
      setOrders(list)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (session) refreshAll()
  }, [session])

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'done') {
      return orders.filter((o) => o.assignmentStatus === 'COMPLETED' || ['DELIVERED', 'RETURNED', 'RETURNING'].includes(o.currentStatus))
    }
    return orders.filter((o) => o.assignmentStatus === 'ASSIGNED' || o.assignmentStatus === 'ACCEPTED')
  }, [orders, orderFilter])

  async function toggleStatus() {
    if (!profile || profile.workingStatus === 'SUSPENDED') return
    const next = profile.workingStatus === 'OFFLINE' ? 'AVAILABLE' : 'OFFLINE'
    setError('')
    try {
      await apiRequest('/api/shipper/status', {
        method: 'POST',
        body: JSON.stringify({ workingStatus: next }),
      })
      showToast(next === 'AVAILABLE' ? 'Đã bật sẵn sàng nhận đơn' : 'Đã chuyển ngoại tuyến')
      await refreshAll()
    } catch (err) {
      setError(err.message)
    }
  }

  async function runAction(orderId, endpoint, body, successMessage) {
    setBusyId(orderId)
    setError('')
    try {
      await apiRequest(`/api/shipper/orders/${orderId}/${endpoint}`, {
        method: 'POST',
        body: body ? JSON.stringify(body) : undefined,
      })
      showToast(successMessage)
      await refreshAll()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function handleConfirmDeliver(payload) {
    if (!deliveringOrder) return
    const coords = await getLocation()
    const order = deliveringOrder
    await runAction(
      order.orderId,
      'deliver',
      { ...payload, ...coords },
      order.codAmount > 0
        ? `Giao thành công · Đã thu COD ${formatMoney(order.codAmount)}`
        : 'Giao hàng thành công!',
    )
    setDeliveringOrder(null)
  }

  async function handleConfirmFail(event) {
    event.preventDefault()
    if (!failingOrder) return
    const reason = (customReason.trim() || failReason).trim()
    if (!reason) return
    const coords = await getLocation()
    await runAction(
      failingOrder.orderId,
      'fail',
      { failureReason: reason, ...coords },
      'Đã ghi nhận giao thất bại',
    )
    setFailingOrder(null)
    setCustomReason('')
  }

  function handleLogout() {
    clearSession()
    setSession(null)
    setProfile(null)
    setOrders([])
  }

  if (activationToken) {
    return (
      <ActivateScreen
        token={activationToken}
        onActivated={(email, msg) => {
          window.history.replaceState({}, '', '/')
          setActivationToken(null)
          setLoginEmail(email)
          setLoginNotice(msg || 'Kích hoạt thành công! Vui lòng đăng nhập.')
        }}
        onCancel={() => {
          window.history.replaceState({}, '', '/')
          setActivationToken(null)
        }}
      />
    )
  }

  if (!session) {
    return (
      <>
        <LoginScreen onLogin={setSession} initialEmail={loginEmail} notice={loginNotice} />
        {installPrompt && (
          <div style={{ position: 'fixed', bottom: 16, left: 16, right: 16, display: 'flex', justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary btn-lg" style={{ maxWidth: 390, boxShadow: '0 8px 24px rgba(37,99,235,0.35)' }} onClick={handleInstallApp}>
              📲 Cài app về điện thoại
            </button>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <div className="header-brand">HNX Shipper</div>
          <div className="header-sub">
            {profile ? `${profile.shipperCode} · ${profile.fullName}` : 'Đang tải...'}
          </div>
        </div>
        {profile && (
          <button
            type="button"
            className={`status-pill status-${profile.workingStatus}`}
            onClick={toggleStatus}
            disabled={profile.workingStatus === 'SUSPENDED'}
          >
            {profile.workingStatus === 'AVAILABLE'
              ? '● Sẵn sàng'
              : profile.workingStatus === 'BUSY'
                ? '● Đang giao'
                : profile.workingStatus === 'SUSPENDED'
                  ? '● Tạm khóa'
                  : '○ Ngoại tuyến'}
          </button>
        )}
      </header>

      <main className="app-content">
        {toast && <div className="toast">{toast}</div>}
        {error && <div className="alert">{error}</div>}
        {installPrompt && (
          <button type="button" className="btn btn-primary btn-lg" onClick={handleInstallApp}>
            📲 Cài HNExpress Shipper về máy
          </button>
        )}

        {tab === 'tasks' && (
          <>
            <div className="summary-row">
              <div className="summary-card">
                <span>Đang giữ</span>
                <strong>{profile?.activeOrders ?? 0}</strong>
              </div>
              <div className="summary-card">
                <span>Xong hôm nay</span>
                <strong>{profile?.completedToday ?? 0}</strong>
              </div>
              <div className="summary-card">
                <span>COD hôm nay</span>
                <strong>{formatMoney(profile?.codCollectedToday)}</strong>
              </div>
            </div>

            <div className="segment">
              <button
                type="button"
                className={orderFilter === 'active' ? 'active' : ''}
                onClick={() => setOrderFilter('active')}
              >
                Cần xử lý ({orders.filter((o) => o.assignmentStatus === 'ASSIGNED' || o.assignmentStatus === 'ACCEPTED').length})
              </button>
              <button
                type="button"
                className={orderFilter === 'done' ? 'active' : ''}
                onClick={() => setOrderFilter('done')}
              >
                Đã xong / Hoàn
              </button>
              <button type="button" className="refresh-btn" onClick={refreshAll} disabled={loading}>
                ↻
              </button>
            </div>

            <div className="orders-list-grid">
              {filteredOrders.map((order) => {
                const isBusy = busyId === order.orderId
                const mapsQuery = encodeURIComponent(order.receiverAddress)
                const isActive = order.assignmentStatus === 'ASSIGNED' || order.assignmentStatus === 'ACCEPTED'
                return (
                  <article key={order.id} className="order-card">
                    <div className="order-card-top">
                      <div>
                        <strong className="code">{order.trackingNumber}</strong>
                        {order.shopOrderCode && <div className="tiny">Shop: {order.shopOrderCode}</div>}
                      </div>
                      <span className={`badge badge-${order.currentStatus}`}>
                        {STATUS_LABELS[order.currentStatus] || order.currentStatus}
                      </span>
                    </div>

                    <div className="order-info">
                      <div><strong>Nhận:</strong> {order.receiverName} · <a href={`tel:${order.receiverPhone}`}>{order.receiverPhone}</a></div>
                      <div><strong>Đ/C:</strong> {order.receiverAddress}</div>
                      <div><strong>Hàng:</strong> {order.itemSummary} ({Number(order.totalWeight)} kg)</div>
                      <div className="money-row">
                        <span>COD: <strong>{formatMoney(order.codAmount)}</strong></span>
                        <span>Lần giao: <strong>{order.attemptCount}/3</strong></span>
                      </div>
                      {order.note && <div className="tiny">Ghi chú: {order.note}</div>}
                    </div>

                    <div className="quick-links">
                      <a className="btn btn-soft" href={`tel:${order.receiverPhone}`}>📞 Gọi nhận</a>
                      <a className="btn btn-soft" href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`} target="_blank" rel="noreferrer">🗺 Chỉ đường</a>
                    </div>

                    {isActive && (
                      <div className="action-grid">
                        {order.assignmentStatus === 'ASSIGNED' && (
                          <>
                            <button className="btn btn-primary" disabled={isBusy} onClick={() => runAction(order.orderId, 'accept', null, 'Đã nhận đơn!')}>
                              Nhận đơn
                            </button>
                            <button className="btn btn-outline" disabled={isBusy} onClick={() => runAction(order.orderId, 'reject', null, 'Đã từ chối đơn')}>
                              Từ chối
                            </button>
                          </>
                        )}

                        {order.assignmentStatus === 'ACCEPTED' && ['CREATED', 'WAITING_PICKUP'].includes(order.currentStatus) && (
                          <button className="btn btn-primary span-2" disabled={isBusy} onClick={() => runAction(order.orderId, 'pickup', null, 'Đã xác nhận lấy hàng!')}>
                            Xác nhận đã lấy hàng
                          </button>
                        )}

                        {order.assignmentStatus === 'ACCEPTED' && ['PICKED_UP', 'AT_ORIGIN_WAREHOUSE', 'AT_DESTINATION_WAREHOUSE', 'DELIVERY_FAILED'].includes(order.currentStatus) && (
                          <button className="btn btn-primary span-2" disabled={isBusy} onClick={() => runAction(order.orderId, 'out-for-delivery', null, 'Bắt đầu đi giao!')}>
                            Bắt đầu đi giao
                          </button>
                        )}

                        {order.assignmentStatus === 'ACCEPTED' && ['OUT_FOR_DELIVERY', 'PICKED_UP', 'DELIVERY_FAILED'].includes(order.currentStatus) && (
                          <>
                            <button className="btn btn-success" disabled={isBusy} onClick={() => setDeliveringOrder(order)}>
                              ✓ Giao xong
                            </button>
                            <button className="btn btn-danger" disabled={isBusy} onClick={() => setFailingOrder(order)}>
                              ✕ Thất bại
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </article>
                )
              })}

              {!loading && filteredOrders.length === 0 && (
                <div className="empty">
                  <strong>Chưa có đơn nào</strong>
                  <p>Khi điều phối phân công đơn cho bạn, đơn sẽ hiện ngay tại đây.</p>
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'cod' && (
          <section className="stack">
            <article className="panel-card highlight">
              <span>Tổng tiền COD đang giữ (chưa đối soát)</span>
              <h2>{formatMoney(profile?.totalCodHolding)}</h2>
            </article>
            <article className="panel-card">
              <span>Đã thu trong hôm nay</span>
              <h3>{formatMoney(profile?.codCollectedToday)}</h3>
            </article>
            <p className="muted center">
              Mỗi đơn có COD khi bấm “✓ Giao xong” sẽ tự cộng vào đây để cuối ngày bàn giao về bưu cục.
            </p>
          </section>
        )}

        {tab === 'profile' && (
          <section className="stack">
            <article className="panel-card">
              <h3>{profile?.fullName}</h3>
              <p><strong>Mã shipper:</strong> {profile?.shipperCode}</p>
              <p><strong>Email:</strong> {profile?.email}</p>
              <p><strong>SĐT:</strong> {profile?.phone || '-'}</p>
              <p><strong>Phương tiện:</strong> {profile?.vehicleType || '-'}</p>
              <p><strong>Biển số:</strong> {profile?.licensePlate || '-'}</p>
            </article>
            <button type="button" className="btn btn-danger btn-lg" onClick={handleLogout}>
              Đăng xuất
            </button>
          </section>
        )}
      </main>

      {deliveringOrder && (
        <DeliverPodSheet
          order={deliveringOrder}
          busy={busyId === deliveringOrder.orderId}
          onCancel={() => setDeliveringOrder(null)}
          onConfirm={handleConfirmDeliver}
        />
      )}

      {failingOrder && (
        <div className="sheet-backdrop">
          <form className="sheet" onSubmit={handleConfirmFail}>
            <h3>Báo giao thất bại</h3>
            <p className="muted">{failingOrder.trackingNumber} (Lần {failingOrder.attemptCount + 1}/3)</p>
            <div className="reason-list">
              {FAIL_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  className={failReason === reason && !customReason ? 'active' : ''}
                  onClick={() => {
                    setFailReason(reason)
                    setCustomReason('')
                  }}
                >
                  {reason}
                </button>
              ))}
            </div>
            <input
              placeholder="Hoặc nhập lý do khác..."
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
            />
            {failingOrder.attemptCount >= 2 && (
              <p className="alert">Đây là lần 3: đơn sẽ tự động chuyển sang Đang hoàn hàng.</p>
            )}
            <div className="action-grid">
              <button type="button" className="btn btn-outline" onClick={() => setFailingOrder(null)}>Hủy</button>
              <button type="submit" className="btn btn-danger">Xác nhận</button>
            </div>
          </form>
        </div>
      )}

      <nav className="bottom-nav">
        <button type="button" className={tab === 'tasks' ? 'active' : ''} onClick={() => setTab('tasks')}>
          📦<span>Nhiệm vụ</span>
        </button>
        <button type="button" className={tab === 'cod' ? 'active' : ''} onClick={() => setTab('cod')}>
          💵<span>COD</span>
        </button>
        <button type="button" className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}>
          👤<span>Tôi</span>
        </button>
      </nav>
    </div>
  )
}
