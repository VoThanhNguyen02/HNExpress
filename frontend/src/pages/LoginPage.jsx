import { useState } from 'react'
import hnExpressLogo from '../assets/hn-express-logo.png'
import { login } from '../services/authService.js'

function LoginPage({ onLogin, onGoToRegister, onForgotPassword, onTrackOrder }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu.')
      return
    }

    try {
      setLoading(true)
      const session = await login({ email, password, remember })
      onLogin(session)
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-visual" aria-label="Giới thiệu HN Express">
        <div className="login-visual-content">
          <span className="login-kicker">LOGISTICS MANAGEMENT SYSTEM</span>
          <h1>
            Điều hành giao vận
            <br />
            nhanh hơn mỗi ngày.
          </h1>
          <p>
            Theo dõi đơn hàng, kho vận và đội ngũ giao nhận trên một nền tảng
            thống nhất.
          </p>
          <div className="login-features">
            <span>
              <b>✓</b> Theo dõi trạng thái thời gian thực
            </span>
            <span>
              <b>✓</b> Điều phối tập trung và chính xác
            </span>
            <span>
              <b>✓</b> Quản lý COD minh bạch
            </span>
          </div>
        </div>
        <div className="login-route" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <header className="login-brand">
            <img src={hnExpressLogo} alt="HN Express" />
            <small>Logistics Management</small>
          </header>

          <div className="login-heading">
            <h2>Chào mừng trở lại</h2>
            <p>Đăng nhập để tiếp tục quản lý hệ thống HN Express.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <label className="login-field">
              <span>Email</span>
              <div className="login-input-wrap">
                <span aria-hidden="true">@</span>
                <input
                  type="email"
                  value={email}
                  placeholder="name@hnexpress.vn"
                  autoComplete="username"
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
            </label>

            <label className="login-field">
              <span>Mật khẩu</span>
              <div className="login-input-wrap">
                <span aria-hidden="true">●</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  placeholder="Nhập mật khẩu"
                  autoComplete="current-password"
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                >
                  {showPassword ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
            </label>

            <div className="login-options">
              <label>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                />{' '}
                Ghi nhớ đăng nhập
              </label>
              <button type="button" onClick={onForgotPassword}>
                Quên mật khẩu?
              </button>
            </div>

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}
            <button className="login-submit" type="submit" disabled={loading}>
              {loading ? (
                <>
                  <span className="login-spinner" /> Đang đăng nhập...
                </>
              ) : (
                'Đăng nhập'
              )}
            </button>
          </form>

          <div className="register-switch">
            <span>Chưa có tài khoản?</span>

            <button type="button" onClick={onGoToRegister}>
              Đăng ký ngay
            </button>
          </div>

          <div className="register-switch" style={{ marginTop: 10 }}>
            <button type="button" onClick={onTrackOrder}>
              🔎 Tra cứu hành trình vận đơn (không cần đăng nhập)
            </button>
          </div>

          <div className="login-demo">
            <strong>Tài khoản dùng thử</strong>
            <span>admin@hnexpress.vn</span>
            <span>Mật khẩu: Admin@123</span>
          </div>
          <footer>© 2026 HN Express. Hệ thống quản lý vận hành.</footer>
        </div>
      </section>
    </main>
  )
}

export default LoginPage
