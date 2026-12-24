import { useState } from 'react'
import hnExpressLogo from '../assets/hn-express-logo.png'
import {
  forgotPassword,
  verifyResetCode,
  resetPassword,
} from '../services/authService.js'

function ForgotPasswordPage({ onBackToLogin }) {
  const [step, setStep] = useState('request')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [deliveryMode, setDeliveryMode] = useState('email')

  async function handleRequestSubmit(event) {
    event.preventDefault()

    setError('')
    setMessage('')

    if (!email.trim()) {
      setError('Vui lòng nhập email.')
      return
    }

    try {
      setLoading(true)

      const result = await forgotPassword(email)

      setMessage(result.message)
      setDeliveryMode(result.deliveryMode)
      setStep('verify')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }
  async function handleVerifySubmit(event) {
    event.preventDefault()

    setError('')
    setMessage('')

    if (!/^\d{6}$/.test(code)) {
      setError('Mã xác minh phải gồm 6 chữ số.')
      return
    }

    try {
      setLoading(true)

      const result = await verifyResetCode({
        email,
        code,
      })

      setMessage(result.message)
      setStep('reset')
    } catch (verifyError) {
      setError(verifyError.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleResetSubmit(event) {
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

    try {
      setLoading(true)
      await resetPassword({
        email,
        code,
        newPassword: password,
        confirmPassword,
      })
      setPassword('')
      setConfirmPassword('')
      setStep('done')
      setMessage(
        'Đổi mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.',
      )
      setTimeout(() => {
        onBackToLogin()
      }, 1500)
    } catch (resetError) {
      setError(resetError.message)
    } finally {
      setLoading(false)
    }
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

          <ul className="auth-steps" aria-label="Tiến trình khôi phục mật khẩu">
            <li className={step === 'request' ? 'active' : 'done'}>
              <b>{step === 'request' ? '1' : '✓'}</b>
              <span>Email</span>
            </li>
            <li className={step === 'verify' ? 'active' : step === 'reset' || step === 'done' ? 'done' : ''}>
              <b>{step === 'reset' || step === 'done' ? '✓' : '2'}</b>
              <span>Xác minh</span>
            </li>
            <li className={step === 'reset' ? 'active' : step === 'done' ? 'done' : ''}>
              <b>{step === 'done' ? '✓' : '3'}</b>
              <span>Đặt lại</span>
            </li>
          </ul>

          <div className="login-heading">
            <h2>Quên mật khẩu?</h2>
            <p>Nhập email đã đăng ký để nhận mã xác minh.</p>
          </div>

          {step === 'request' ? (
            <form className="login-form auth-form-single" onSubmit={handleRequestSubmit}>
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
            <form className="login-form auth-form-single" onSubmit={handleVerifySubmit}>
              <div className="forgot-verification">
                <h3>Nhập mã xác minh</h3>
                <p>
                  {deliveryMode === 'development-log'
                    ? 'Môi trường phát triển: xem mã xác minh trong log backend.'
                    : `Nếu tài khoản tồn tại, mã xác minh sẽ được gửi đến: ${email}`}
                </p>
              </div>

              <label className="login-field">
                <span>Mã xác minh (6 chữ số)</span>

                <input
                  className="otp-input"
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="••••••"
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
                disabled={loading}
                onClick={() => setStep('request')}
              >
                Thay đổi email
              </button>
            </form>
          ) : step === 'done' ? (
            <div className="login-form auth-form-single">
              <p className="register-success" role="status">
                Đổi mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.
              </p>

              <button
                className="login-submit"
                type="button"
                onClick={onBackToLogin}
              >
                Đăng nhập ngay
              </button>
            </div>
          ) : (
            <form className="login-form auth-form-single" onSubmit={handleResetSubmit}>
              <div className="forgot-verification">
                <h3>Đặt lại mật khẩu mới</h3>
                <p>Mật khẩu phải có ít nhất 8 ký tự.</p>
              </div>

              <label className="login-field">
                <span>Mật khẩu mới</span>

                <div className="password-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Nhập mật khẩu mới"
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
              </label>

              <label className="login-field">
                <span>Xác nhận mật khẩu</span>
                <div className="password-wrap">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                  >
                    {showConfirmPassword ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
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
