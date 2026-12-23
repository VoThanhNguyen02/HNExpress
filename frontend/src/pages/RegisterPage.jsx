import { useState } from 'react'
import hnExpressLogo from '../assets/hn-express-logo.png'
import { register } from '../services/authService.js'

function RegisterPage({ onBackToLogin }) {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })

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

    if (!/^0\d{9}$/.test(form.phone.trim())) {
      setError('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.')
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

      await register(form)
      setSuccess('Đăng ký tài khoản thành công. Bạn có thể đăng nhập ngay.')
      setForm({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
      })
    } catch (registerError) {
      setError(registerError.message)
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
            Tạo tài khoản khách hàng để quản lý đơn hàng và theo dõi hành trình
            giao nhận.
          </p>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card register-card">
          <header className="login-brand">
            <img src={hnExpressLogo} alt="HN Express" />
            <small>Logistics Management</small>
          </header>

          <div className="login-heading">
            <h2>Tạo tài khoản</h2>
            <p>Điền thông tin để đăng ký tài khoản khách hàng.</p>
          </div>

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
              <span>Số điện thoại</span>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="0901234567"
                required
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

            {success && (
              <p className="register-success" role="status">
                {success}
              </p>
            )}

            <button className="login-submit" type="submit" disabled={loading}>
              {loading ? 'Đang đăng ký...' : 'Đăng ký'}
            </button>
          </form>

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
