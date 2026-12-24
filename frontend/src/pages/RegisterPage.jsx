import { useState } from 'react'
import hnExpressLogo from '../assets/hn-express-logo.png'
import {
  register,
  verifyEmail,
  resendVerification,
} from '../services/authService.js'

function RegisterPage({ onBackToLogin }) {
  const [step, setStep] = useState('form')
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [code, setCode] = useState('')
  const [deliveryMode, setDeliveryMode] = useState('email')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!form.fullName.trim()) {
      setError('Vui lòng nhập họ và tên.')
      return
    }

    if (!form.email.trim()) {
      setError('Vui lòng nhập email.')
      return
    }

    if (form.password.length < 8) {
      setError('Mật khẩu phải có ít nhất 8 ký tự.')
      return
    }

    if (form.password !== form.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }

    try {
      setLoading(true)
      const result = await register(form)
      setDeliveryMode(result.deliveryMode || 'email')
      setStep('verify')
      setSuccess(
        result.message || 'Đã gửi mã xác minh 6 chữ số tới email của bạn.',
      )
    } catch (registerError) {
      setError(registerError.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleVerify(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!/^\d{6}$/.test(code.trim())) {
      setError('Mã xác minh phải gồm đúng 6 chữ số.')
      return
    }

    try {
      setLoading(true)
      const result = await verifyEmail({ email: form.email, code })
      setSuccess(
        result.message ||
          'Xác minh email thành công! Bạn có thể đăng nhập ngay.',
      )
      setStep('done')
    } catch (verifyError) {
      setError(verifyError.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    setError('')
    setSuccess('')
    try {
      setLoading(true)
      const result = await resendVerification(form.email)
      setDeliveryMode(result.deliveryMode || 'email')
      setSuccess(result.message || 'Đã gửi lại mã xác minh mới.')
    } catch (resendError) {
      setError(resendError.message)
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
            Bắt đầu vận hành
            <br />
            cùng HN Express.
          </h1>

          <p>
            Đăng ký bằng email và xác minh mã OTP để quản lý đơn hàng, theo dõi
            hành trình giao nhận an toàn.
          </p>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card register-card">
          <header className="login-brand">
            <img src={hnExpressLogo} alt="HN Express" />
            <small>Logistics Management</small>
          </header>

          <ul className="auth-steps" aria-label="Tiến trình đăng ký">
            <li className={step === 'form' ? 'active' : 'done'}>
              <b>{step === 'form' ? '1' : '✓'}</b>
              <span>Thông tin</span>
            </li>
            <li className={step === 'verify' ? 'active' : step === 'done' ? 'done' : ''}>
              <b>{step === 'done' ? '✓' : '2'}</b>
              <span>Xác minh</span>
            </li>
            <li className={step === 'done' ? 'active' : ''}>
              <b>3</b>
              <span>Hoàn tất</span>
            </li>
          </ul>

          <div className="login-heading">
            <h2>
              {step === 'verify'
                ? 'Xác minh email'
                : step === 'done'
                  ? 'Hoàn tất đăng ký'
                  : 'Tạo tài khoản'}
            </h2>
            <p>
              {step === 'verify'
                ? deliveryMode === 'development-log'
                  ? 'Môi trường phát triển: xem mã OTP 6 số trong log backend.'
                  : `Nhập mã 6 chữ số đã gửi đến ${form.email}`
                : step === 'done'
                  ? 'Tài khoản của bạn đã sẵn sàng sử dụng.'
                  : 'Đăng ký nhanh bằng email (SĐT có thể cập nhật sau khi đặt hàng).'}
            </p>
          </div>

          {step === 'form' && (
            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <label className="login-field">
                <span>Họ và tên</span>
                <input
                  type="text"
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Nguyễn Văn A"
                  required
                />
              </label>

              <label className="login-field">
                <span>Email</span>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  required
                />
              </label>

              <label className="login-field">
                <span>Số điện thoại (tùy chọn)</span>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Có thể bổ sung sau trong hồ sơ"
                />
              </label>

              <label className="login-field">
                <span>Mật khẩu</span>
                <div className="password-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Tối thiểu 8 ký tự"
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
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Nhập lại mật khẩu"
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

              <button className="login-submit" type="submit" disabled={loading}>
                {loading ? 'Đang gửi mã...' : 'Đăng ký & nhận mã xác minh'}
              </button>
            </form>
          )}

          {step === 'verify' && (
            <form className="login-form auth-form-single" onSubmit={handleVerify} noValidate>
              <label className="login-field">
                <span>Mã xác minh (6 chữ số)</span>
                <input
                  className="otp-input"
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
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

              {success && (
                <p className="register-success" role="status">
                  {success}
                </p>
              )}

              <button className="login-submit" type="submit" disabled={loading}>
                {loading ? 'Đang xác minh...' : 'Xác minh & kích hoạt tài khoản'}
              </button>

              <div className="auth-action-row">
                <button
                  className="forgot-back-button"
                  type="button"
                  disabled={loading}
                  onClick={handleResend}
                >
                  Gửi lại mã
                </button>

                <button
                  className="forgot-back-button"
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setStep('form')
                    setCode('')
                    setError('')
                    setSuccess('')
                  }}
                >
                  Đổi email khác
                </button>
              </div>
            </form>
          )}

          {step === 'done' && (
            <div className="login-form auth-form-single">
              <p className="register-success" role="status">
                {success}
              </p>
              <button
                className="login-submit"
                type="button"
                onClick={onBackToLogin}
              >
                Đăng nhập ngay
              </button>
            </div>
          )}

          <div className="register-switch">
            <span>Đã có tài khoản?</span>
            <button type="button" onClick={onBackToLogin}>
              Đăng nhập ngay
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

export default RegisterPage
