import { useState } from 'react'
import hnExpressLogo from '../assets/hn-express-logo.png'

function ForgotPasswordPage({ onBackToLogin }) {
  const [step, setStep] = useState('request')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  function handleRequestSubmit(event) {
    event.preventDefault()

    setError('')
    setMessage('')

    if (!email.trim()) {
      setError('Vui lòng nhập email.')
      return
    }

    setStep('verify')
  }
  function handleVerifySubmit(event) {
    event.preventDefault()

    setError('')
    setMessage('')

    if (!/^\d{6}$/.test(code)) {
      setError('Mã xác minh phải gồm 6 chữ số.')
      return
    }
    setStep('reset')
  }

  function handleResetSubmit(event) {
    event.preventDefault()

    setError('')
    setMessage('')

    if (password.length < 8) {
      setError('Mật khẩu phải có ít nhất 8 ký tự.')
      return
    }

    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }

    setMessage('Mật khẩu mới hợp lệ.')
  }

  return (
    <main className="login-page">
      <section
        className="login-visual"
        aria-label="Khôi phục tài khoản HN Express"
      >
        <div className="login-visual-content">
          <span className="login-kicker">ACCOUNT RECOVERY</span>

          <h1>
            Khôi phục quyền
            <br />
            truy cập của bạn.
          </h1>

          <p>Xác minh tài khoản và thiết lập mật khẩu mới một cách an toàn.</p>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card register-card forgot-card">
          <header className="login-brand">
            <img src={hnExpressLogo} alt="HN Express" />
            <small>Logistics Management</small>
          </header>

          <div className="login-heading">
            <h2>Quên mật khẩu?</h2>
            <p>Nhập email đã đăng ký để nhận mã xác minh.</p>
          </div>

          {step === 'request' ? (
            <form className="login-form" onClick={handleRequestSubmit}>
              <label className="login-field">
                <span>Email</span>

                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  required
                />
              </label>

              {error && (
                <p className="login-error" role="alert">
                  {error}
                </p>
              )}

              <button className="login-submit" type="submit" disabled={loading}>
                {loading ? 'Đang gửi...' : 'Gửi mã xác minh'}
              </button>
            </form>
          ) : step === 'verify' ? (
            <form className="login-form" onSubmit={handleVerifySubmit}>
              <div className="forgot-verification">
                <h3>Nhập mã xác minh</h3>
                <p>Mã đã được gửi đến: {email}</p>
              </div>

              <label className="login-field">
                <span>Mã xác minh</span>

                <input
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="Nhập 6 chữ số"
                  maxLength={6}
                  required
                />
              </label>

              {error && (
                <p className="login-error" role="alert">
                  {error}
                </p>
              )}

              <button className="login-submit" type="submit" disabled={loading}>
                Xác minh
              </button>

              <button
                className="forgot-back-button"
                type="button"
                onClick={() => setStep('request')}
              >
                Thay đổi email
              </button>
            </form>
          ) : (
            <form className="login-form" onSubmit={handleResetSubmit}>
              <div className="forgot-verification">
                <h3>Đặt lại mật khẩu mới</h3>
                <p>Mật khẩu phải ít nhất có 8 ký tự</p>
              </div>

              <label className="login-field">
                <span>Mật khẩu mới</span>

                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Nhập mật khẩu mới"
                  minLength={8}
                  required
                />
              </label>

              <label className="login-field">
                <span>Xác nhận mật khẩu</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  minLength={8}
                  required
                />
              </label>

              {error && (
                <p className="login-error" role="alert">
                  {error}
                </p>
              )}

              {message && (
                <p className="register-success" role="status">
                  {message}
                </p>
              )}
              <button className="login-submit" type="submit" disabled={loading}>
                Đặt lại mật khẩu
              </button>
            </form>
          )}

          <div className="register-switch">
            <span>Đã nhớ mật khẩu?</span>

            <button type="button" onClick={onBackToLogin}>
              Quay lại đăng nhập
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

export default ForgotPasswordPage
