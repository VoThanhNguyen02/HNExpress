import { useEffect, useMemo, useState } from 'react'
import {
  apiRequest,
  clearSession,
  getSession,
  saveSession,
} from './services/api.js'
import {
  disconnectShipperRealtime,
  subscribeShipperRealtime,
} from './services/realtime.js'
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

const FAIL_REASON_OPTIONS = [
  { code: 'NO_ANSWER', label: 'Khách không nghe máy' },
  { code: 'RESCHEDULED', label: 'Khách hẹn giao lại sau' },
  { code: 'WRONG_ADDRESS', label: 'Sai địa chỉ / không tìm thấy nhà' },
  { code: 'REFUSED', label: 'Khách từ chối nhận hàng' },
  { code: 'OTHER', label: 'Lý do khác' },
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
  const [showPassword, setShowPassword] = useState(false)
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
        throw new Error(
          'Tài khoản này chưa có quyền SHIPPER. Vui lòng tạo tài khoản shipper trên trang Admin.',
        )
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
        {notice && (
          <p className="toast login-toast">
            {notice}
          </p>
        )}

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
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              required
            />
          </label>
          <button
            type="button"
            className="btn btn-soft"
            aria-pressed={showPassword}
            onClick={() => setShowPassword((current) => !current)}
          >
            {showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          </button>
          {error && <p className="alert">{error}</p>}
          <button
            className="btn btn-primary btn-lg"
            type="submit"
            disabled={loading}
          >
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
  const [showPasswords, setShowPasswords] = useState(false)

  useEffect(() => {
    apiRequest(`/api/shipper/activate/${encodeURIComponent(token)}`)
      .then(setInfo)
      .catch((err) => {
        if (err?.data?.alreadyActivated) {
          onActivated(
            err.data.email || '',
            err.data.message ||
              'Tài khoản đã được kích hoạt. Vui lòng đăng nhập!',
          )
          return
        }
        setError(err.message)
      })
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
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={onCancel}
            >
              Về màn đăng nhập
            </button>
          </div>
        )}

        {!loading && info && (
          <form onSubmit={handleSubmit} className="stack">
            <p className="muted activate-summary">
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
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới"
                required
              />
            </label>
            <label className="field">
              <span>Xác nhận mật khẩu</span>
              <input
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                required
              />
            </label>
            <button
              type="button"
              className="btn btn-soft"
              aria-pressed={showPasswords}
              onClick={() => setShowPasswords((current) => !current)}
            >
              {showPasswords ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            </button>
            {error && <p className="alert">{error}</p>}
            <button
              className="btn btn-primary btn-lg"
              type="submit"
              disabled={submitting}
            >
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
  const [loginEmail, setLoginEmail] = useState(
    () => new URLSearchParams(window.location.search).get('email') || '',
  )
  const [loginNotice, setLoginNotice] = useState('')
  const [installPrompt, setInstallPrompt] = useState(null)

  useEffect(() => {
    const onBeforeInstall = (event) => {
      event.preventDefault()
      setInstallPrompt(event)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    return () =>
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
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
  const [searchKeyword, setSearchKeyword] = useState('')
  const [taskFilter, setTaskFilter] = useState('all')
  const [loading, setLoading] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [failingOrder, setFailingOrder] = useState(null)
  const [deliveringOrder, setDeliveringOrder] = useState(null)
  const [returningOrder, setReturningOrder] = useState(null)
  const [failReasonCode, setFailReasonCode] = useState(
    FAIL_REASON_OPTIONS[0].code,
  )
  const [customReason, setCustomReason] = useState('')

  useEffect(() => {
    const onUnauthorized = () => {
      disconnectShipperRealtime()
      setSession(null)
    }
    window.addEventListener('hnx-shipper:unauthorized', onUnauthorized)
    return () =>
      window.removeEventListener('hnx-shipper:unauthorized', onUnauthorized)
  }, [])

  function showToast(message) {
    setToast(message)
    setTimeout(() => setToast(''), 2500)
  }

  async function refreshAll({ silent = false } = {}) {
    if (!session) return
    if (!silent) {
      setLoading(true)
      setError('')
    }
    try {
      const [me, list] = await Promise.all([
        apiRequest('/api/shipper/me'),
        apiRequest('/api/shipper/orders'),
      ])
      setProfile(me)
      setOrders(list)
    } catch (err) {
      if (!silent) setError(err.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    if (session) refreshAll()
  }, [session])

  useEffect(() => {
    if (!session || busyId || deliveringOrder || failingOrder || returningOrder)
      return undefined
    let inFlight = false
    let debounceTimer = null

    const run = async () => {
      if (document.hidden || inFlight) return
      inFlight = true
      try {
        await refreshAll({ silent: true })
      } finally {
        inFlight = false
      }
    }

    const unsubscribe = subscribeShipperRealtime((payload) => {
      if (payload?.action === 'assigned') {
        showToast('🔔 Có đơn hàng mới được phân công!')
      } else if (payload?.action === 'order_cancelled') {
        showToast('⚠ Một đơn hàng đã bị hủy — vui lòng không đi giao!')
      }
      if (debounceTimer) window.clearTimeout(debounceTimer)
      debounceTimer = window.setTimeout(run, 150)
    })

    const timer = window.setInterval(run, 30000)
    const onVisibility = () => {
      if (!document.hidden) run()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      if (debounceTimer) window.clearTimeout(debounceTimer)
      window.clearInterval(timer)
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [session, busyId, deliveringOrder, failingOrder, returningOrder])

  const activeNormalCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          (o.assignmentStatus === 'ASSIGNED' ||
            o.assignmentStatus === 'ACCEPTED') &&
          o.currentStatus !== 'DELIVERY_FAILED' &&
          o.currentStatus !== 'RETURNING',
      ).length,
    [orders],
  )

  const retryOrReturnCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.currentStatus === 'RETURNING' ||
          ((o.assignmentStatus === 'ASSIGNED' ||
            o.assignmentStatus === 'ACCEPTED') &&
            o.currentStatus === 'DELIVERY_FAILED'),
      ).length,
    [orders],
  )

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'retry') {
      return orders.filter(
        (o) =>
          o.currentStatus === 'RETURNING' ||
          ((o.assignmentStatus === 'ASSIGNED' ||
            o.assignmentStatus === 'ACCEPTED') &&
            o.currentStatus === 'DELIVERY_FAILED'),
      )
    }
    if (orderFilter === 'done') {
      return orders.filter(
        (o) =>
          ['DELIVERED', 'RETURNED', 'CANCELLED'].includes(o.currentStatus) ||
          (o.assignmentStatus === 'COMPLETED' &&
            o.currentStatus !== 'RETURNING'),
      )
    }
    return orders.filter(
      (o) =>
        (o.assignmentStatus === 'ASSIGNED' ||
          o.assignmentStatus === 'ACCEPTED') &&
        o.currentStatus !== 'DELIVERY_FAILED' &&
        o.currentStatus !== 'RETURNING',
    )
  }, [orders, orderFilter])
  const visibleOrders = useMemo(() => {
    const normalize = (value) =>
      String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .trim()

    const query = normalize(searchKeyword)

    return filteredOrders.filter((order) => {
      const matchesSearch =
        !query ||
        [order.trackingNumber, order.receiverName, order.receiverPhone].some(
          (value) => normalize(value).includes(query),
        )

      const matchesTask =
        orderFilter !== 'active' ||
        taskFilter === 'all' ||
        (taskFilter === 'pickup' &&
          ['CREATED', 'WAITING_PICKUP'].includes(order.currentStatus)) ||
        (taskFilter === 'delivery' &&
          ['PICKED_UP', 'OUT_FOR_DELIVERY'].includes(order.currentStatus))

      return matchesSearch && matchesTask
    })
  }, [filteredOrders, searchKeyword, taskFilter, orderFilter])
  function getCustomerMessage(order) {
    return `Shipper HNExpress sắp giao đơn ${order.trackingNumber}. Anh/chị để ý điện thoại giúp em. Cảm ơn anh/chị!`
  }
  function getSmsLink(order) {
    const phone = String(order.receiverPhone ?? '').replace(/[\s().-]/g, '')

    const recipient = /^0[0-9]{9}$/.test(phone) ? `+84${phone.slice(1)}` : phone

    const message = encodeURIComponent(getCustomerMessage(order))

    return `sms:${recipient}?body=${message}`
  }
  async function copyCustomerMessage(order) {
    try {
      const message = getCustomerMessage(order)
      await navigator.clipboard.writeText(message)
      showToast(
        'Đã sao chép lời nhắn. Mở Zalo và dán vào cuộc trò chuyện của khách.',
      )
    } catch {
      showToast('Không thể sao chép lời nhắn. Vui lòng thử lại.')
    }
  }
  async function copyAddress(address) {
    if (!address?.trim()) {
      showToast('Đơn này chưa có địa chỉ.')
      return
    }

    try {
      await navigator.clipboard.writeText(address.trim())
      showToast('Đã sao chép địa chỉ.')
    } catch {
      showToast(
        'Không thể sao chép. Vui lòng chọn địa chỉ và sao chép thủ công.',
      )
    }
  }
  async function toggleStatus() {
    if (!profile || profile.workingStatus === 'SUSPENDED') return
    const next = profile.workingStatus === 'OFFLINE' ? 'AVAILABLE' : 'OFFLINE'
    setError('')
    try {
      await apiRequest('/api/shipper/status', {
        method: 'POST',
        body: JSON.stringify({ workingStatus: next }),
      })
      showToast(
        next === 'AVAILABLE'
          ? 'Đã bật sẵn sàng nhận đơn'
          : 'Đã chuyển ngoại tuyến',
      )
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

  async function handleConfirmReturn(payload) {
    if (!returningOrder) return
    const coords = await getLocation()
    const order = returningOrder
    await runAction(
      order.orderId,
      'confirm-return',
      { ...payload, ...coords },
      'Đã xác nhận hoàn trả hàng cho người gửi!',
    )
    setReturningOrder(null)
  }

  async function handleConfirmFail(event) {
    event.preventDefault()
    if (!failingOrder) return
    const selected =
      FAIL_REASON_OPTIONS.find((opt) => opt.code === failReasonCode) ||
      FAIL_REASON_OPTIONS[0]
    const note = customReason.trim()
    if (selected.code === 'OTHER' && !note) {
      setError('Vui lòng nhập lý do giao thất bại cụ thể.')
      return
    }
    const reasonText =
      selected.code === 'OTHER'
        ? note
        : note
          ? `${selected.label} — ${note}`
          : selected.label
    const coords = await getLocation()
    await runAction(
      failingOrder.orderId,
      'fail',
      {
        failureReasonCode: selected.code,
        failureReason: reasonText,
        ...coords,
      },
      'Đã ghi nhận giao thất bại',
    )
    setFailingOrder(null)
    setFailReasonCode(FAIL_REASON_OPTIONS[0].code)
    setCustomReason('')
  }

  function handleLogout() {
    disconnectShipperRealtime()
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
        <LoginScreen
          onLogin={setSession}
          initialEmail={loginEmail}
          notice={loginNotice}
        />
        {installPrompt && (
          <div className="install-banner">
            <button
              type="button"
              className="btn btn-primary btn-lg install-banner-btn"
              onClick={handleInstallApp}
            >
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
            {profile
              ? `${profile.shipperCode} · ${profile.fullName}`
              : 'Đang tải...'}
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
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={handleInstallApp}
          >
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
                Cần xử lý ({activeNormalCount})
              </button>
              <button
                type="button"
                className={orderFilter === 'retry' ? 'active' : ''}
                onClick={() => setOrderFilter('retry')}
              >
                Giao lại / Hoàn ({retryOrReturnCount})
              </button>
              <button
                type="button"
                className={orderFilter === 'done' ? 'active' : ''}
                onClick={() => setOrderFilter('done')}
              >
                Đã xong
              </button>
              <button
                type="button"
                className="refresh-btn"
                onClick={refreshAll}
                disabled={loading}
              >
                ↻
              </button>
            </div>
            <label className="field">
              <span>Tìm đơn hàng</span>
              <input
                type="search"
                value={searchKeyword}
                onChange={(event) => setSearchKeyword(event.target.value)}
                placeholder="Mã đơn / 4 số cuối mã / tên / SĐT người nhận"
              />
            </label>

            {orderFilter === 'active' && (
              <div className="segment">
                <button
                  type="button"
                  className={taskFilter === 'all' ? 'active' : ''}
                  onClick={() => setTaskFilter('all')}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  className={taskFilter === 'pickup' ? 'active' : ''}
                  onClick={() => setTaskFilter('pickup')}
                >
                  Cần lấy
                </button>
                <button
                  type="button"
                  className={taskFilter === 'delivery' ? 'active' : ''}
                  onClick={() => setTaskFilter('delivery')}
                >
                  Cần giao
                </button>
              </div>
            )}
            <div className="orders-list-grid">
              {visibleOrders.map((order) => {
                const isBusy = busyId === order.orderId
                const mapsQuery = encodeURIComponent(order.receiverAddress)
                const returnMapsQuery = encodeURIComponent(order.senderAddress)
                const isActive =
                  order.assignmentStatus === 'ASSIGNED' ||
                  order.assignmentStatus === 'ACCEPTED'
                const isReturning = order.currentStatus === 'RETURNING'
                const isCancelled = order.currentStatus === 'CANCELLED'
                return (
                  <article key={order.id} className="order-card">
                    <div className="order-card-top">
                      <div>
                        <strong className="code">{order.trackingNumber}</strong>
                        {order.shopOrderCode && (
                          <div className="tiny">
                            Shop: {order.shopOrderCode}
                          </div>
                        )}
                      </div>
                      <span className={`badge badge-${order.currentStatus}`}>
                        {STATUS_LABELS[order.currentStatus] ||
                          order.currentStatus}
                      </span>
                    </div>
                    <div className="order-cod">
                      <span>
                        {order.currentStatus === 'DELIVERED'
                          ? 'COD của đơn đã giao'
                          : ['CANCELLED', 'RETURNING', 'RETURNED'].includes(
                                order.currentStatus,
                              )
                            ? 'COD tham khảo — không thu'
                            : 'COD cần thu khi giao thành công'}
                      </span>
                      <strong>{formatMoney(order.codAmount)}</strong>
                    </div>
                    <div className="order-info">
                      <div>
                        <strong>Nhận:</strong> {order.receiverName} ·{' '}
                        <a href={`tel:${order.receiverPhone}`}>
                          {order.receiverPhone}
                        </a>
                      </div>
                      <div>
                        <strong>Đ/C:</strong> {order.receiverAddress}
                        <button
                          type="button"
                          className="btn btn-soft"
                          onClick={() => copyAddress(order.receiverAddress)}
                        >
                          Sao chép địa chỉ
                        </button>
                      </div>
                      <div>
                        <strong>Hàng:</strong> {order.itemSummary} (
                        {Number(order.totalWeight)} kg)
                      </div>
                      <div className="money-row">
                        <span>
                          Lần giao: <strong>{order.attemptCount}/3</strong>
                        </span>
                      </div>
                      {order.note && (
                        <div className="tiny">Ghi chú: {order.note}</div>
                      )}
                    </div>

                    {isCancelled && (
                      <div className="alert alert-cancelled">
                        ⊘ Đơn hàng đã bị hủy — vui lòng không đi giao.
                      </div>
                    )}

                    {isReturning && (
                      <div className="order-info return-address-box">
                        <div className="return-address-title">
                          ↩ Địa chỉ hoàn trả (Kho / Người gửi)
                        </div>
                        <div>
                          <strong>Người gửi:</strong> {order.senderName} ·{' '}
                          <a href={`tel:${order.senderPhone}`}>
                            {order.senderPhone}
                          </a>
                        </div>
                        <div>
                          <strong>Đ/C hoàn:</strong> {order.senderAddress}
                        </div>
                      </div>
                    )}

                    {!isCancelled && !isReturning && (
                      <div className="quick-links">
                        <a
                          className="btn btn-soft"
                          href={`tel:${order.receiverPhone}`}
                        >
                          📞 Gọi nhận
                        </a>
                        <button
                          type="button"
                          className="btn btn-soft"
                          onClick={() => copyCustomerMessage(order)}
                        >
                          Sao chép lời nhắn Zalo
                        </button>
                        {order.receiverPhone && (
                          <a className="btn btn-soft" href={getSmsLink(order)}>
                            Mở SMS mẫu
                          </a>
                        )}
                        <a
                          className="btn btn-soft"
                          href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          🗺 Chỉ đường
                        </a>
                      </div>
                    )}

                    {isReturning && (
                      <>
                        <div className="quick-links">
                          <a href={`tel:${order.senderPhone}`}>📞 Gọi shop</a>
                          <a
                            className="btn btn-soft"
                            href={`https://www.google.com/maps/search/?api=1&query=${returnMapsQuery}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            🗺 Đường trả shop
                          </a>
                        </div>
                        <div className="action-grid">
                          <button
                            className="btn btn-primary span-2"
                            disabled={isBusy}
                            onClick={() => setReturningOrder(order)}
                          >
                            ↩ Xác nhận đã trả hoàn shop
                          </button>
                        </div>
                      </>
                    )}

                    {isActive && !isCancelled && !isReturning && (
                      <div className="action-grid">
                        {order.assignmentStatus === 'ASSIGNED' && (
                          <>
                            <button
                              className="btn btn-primary"
                              disabled={isBusy}
                              onClick={() =>
                                runAction(
                                  order.orderId,
                                  'accept',
                                  null,
                                  'Đã nhận đơn!',
                                )
                              }
                            >
                              Nhận đơn
                            </button>
                            <button
                              className="btn btn-outline"
                              disabled={isBusy}
                              onClick={() =>
                                runAction(
                                  order.orderId,
                                  'reject',
                                  null,
                                  'Đã từ chối đơn',
                                )
                              }
                            >
                              Từ chối
                            </button>
                          </>
                        )}

                        {order.assignmentStatus === 'ACCEPTED' &&
                          ['CREATED', 'WAITING_PICKUP'].includes(
                            order.currentStatus,
                          ) && (
                            <button
                              className="btn btn-primary span-2"
                              disabled={isBusy}
                              onClick={() =>
                                runAction(
                                  order.orderId,
                                  'pickup',
                                  null,
                                  'Đã xác nhận lấy hàng!',
                                )
                              }
                            >
                              Xác nhận đã lấy hàng
                            </button>
                          )}

                        {order.assignmentStatus === 'ACCEPTED' &&
                          [
                            'PICKED_UP',
                            'AT_ORIGIN_WAREHOUSE',
                            'AT_DESTINATION_WAREHOUSE',
                            'DELIVERY_FAILED',
                          ].includes(order.currentStatus) && (
                            <button
                              className="btn btn-primary span-2"
                              disabled={isBusy}
                              onClick={() =>
                                runAction(
                                  order.orderId,
                                  'out-for-delivery',
                                  null,
                                  'Bắt đầu đi giao!',
                                )
                              }
                            >
                              Bắt đầu đi giao
                            </button>
                          )}

                        {order.assignmentStatus === 'ACCEPTED' &&
                          [
                            'OUT_FOR_DELIVERY',
                            'PICKED_UP',
                            'DELIVERY_FAILED',
                          ].includes(order.currentStatus) && (
                            <>
                              <button
                                className="btn btn-success"
                                disabled={isBusy}
                                onClick={() => setDeliveringOrder(order)}
                              >
                                ✓ Giao xong
                              </button>
                              <button
                                className="btn btn-danger"
                                disabled={isBusy}
                                onClick={() => {
                                  setFailReasonCode(FAIL_REASON_OPTIONS[0].code)
                                  setCustomReason('')
                                  setFailingOrder(order)
                                }}
                              >
                                ✕ Thất bại
                              </button>
                            </>
                          )}
                      </div>
                    )}
                  </article>
                )
              })}

              {!loading && visibleOrders.length === 0 && (
                <div className="empty">
                  <strong>Chưa có đơn nào</strong>
                  <p>
                    Khi điều phối phân công đơn cho bạn, đơn sẽ hiện ngay tại
                    đây.
                  </p>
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
              Mỗi đơn có COD khi bấm “✓ Giao xong” sẽ tự cộng vào đây để cuối
              ngày bàn giao về bưu cục.
            </p>
          </section>
        )}

        {tab === 'profile' && (
          <section className="stack">
            <article className="panel-card">
              <h3>{profile?.fullName}</h3>
              <p>
                <strong>Mã shipper:</strong> {profile?.shipperCode}
              </p>
              <p>
                <strong>Email:</strong> {profile?.email}
              </p>
              <p>
                <strong>SĐT:</strong> {profile?.phone || '-'}
              </p>
              <p>
                <strong>Phương tiện:</strong> {profile?.vehicleType || '-'}
              </p>
              <p>
                <strong>Biển số:</strong> {profile?.licensePlate || '-'}
              </p>
            </article>
            <button
              type="button"
              className="btn btn-danger btn-lg"
              onClick={handleLogout}
            >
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

      {returningOrder && (
        <DeliverPodSheet
          order={returningOrder}
          mode="return"
          busy={busyId === returningOrder.orderId}
          onCancel={() => setReturningOrder(null)}
          onConfirm={handleConfirmReturn}
        />
      )}

      {failingOrder && (
        <div className="sheet-backdrop">
          <form className="sheet" onSubmit={handleConfirmFail}>
            <h3>Báo giao thất bại</h3>
            <p className="muted">
              {failingOrder.trackingNumber} (Lần {failingOrder.attemptCount + 1}
              /3)
            </p>
            <div className="reason-list">
              {FAIL_REASON_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  className={failReasonCode === opt.code ? 'active' : ''}
                  onClick={() => {
                    setFailReasonCode(opt.code)
                    if (opt.code !== 'OTHER') setError('')
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <input
              placeholder={
                failReasonCode === 'OTHER'
                  ? 'Nhập lý do cụ thể (bắt buộc)...'
                  : 'Ghi chú thêm cho điều phối (không bắt buộc)...'
              }
              required={failReasonCode === 'OTHER'}
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
            />
            {failingOrder.attemptCount >= 2 && (
              <p className="alert">
                Đây là lần 3: đơn sẽ tự động chuyển sang Đang hoàn hàng.
              </p>
            )}
            <div className="action-grid">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setFailingOrder(null)}
              >
                Hủy
              </button>
              <button type="submit" className="btn btn-danger">
                Xác nhận
              </button>
            </div>
          </form>
        </div>
      )}

      <nav className="bottom-nav">
        <button
          type="button"
          className={tab === 'tasks' ? 'active' : ''}
          onClick={() => setTab('tasks')}
        >
          📦<span>Nhiệm vụ</span>
        </button>
        <button
          type="button"
          className={tab === 'cod' ? 'active' : ''}
          onClick={() => setTab('cod')}
        >
          💵<span>COD</span>
        </button>
        <button
          type="button"
          className={tab === 'profile' ? 'active' : ''}
          onClick={() => setTab('profile')}
        >
          👤<span>Tôi</span>
        </button>
      </nav>
    </div>
  )
}
