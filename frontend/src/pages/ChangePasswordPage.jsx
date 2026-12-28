import { useState } from 'react'
import { apiRequest } from '../services/apiClient.js'

function getStrength(pw) {
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++
  if (/\d/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  if (!pw) return { score: 0, label: '', tone: '' }
  if (score <= 1) return { score: 1, label: 'Yếu', tone: 'weak' }
  if (score === 2) return { score: 2, label: 'Trung bình', tone: 'medium' }
  if (score === 3) return { score: 3, label: 'Khá mạnh', tone: 'good' }
  return { score: 4, label: 'Rất mạnh', tone: 'strong' }
}

export default function ChangePasswordPage() {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showPw, setShowPw] = useState({
    current: false,
    next: false,
    confirm: false,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const strength = getStrength(form.newPassword)

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    setError('')
    setSuccess('')

    if (form.newPassword.length < 8) {
      setError('Mật khẩu mới phải có ít nhất 8 ký tự.')
      return
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('Xác nhận mật khẩu không khớp.')
      return
    }

    setSaving(true)
    try {
      await apiRequest('/api/profile/change-password', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setShowPw({ current: false, next: false, confirm: false })
      setSuccess('Đã đổi mật khẩu thành công.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="profile-page profile-page--security">
      <div className="page-heading">
        <div>
          <h2>Đổi mật khẩu</h2>
          <p>Bảo vệ tài khoản HN Express của bạn bằng mật khẩu mạnh và duy nhất</p>
        </div>
      </div>

      <article className="panel profile-card">
        <div className="profile-card-head">
          <span className="profile-card-icon profile-card-icon--indigo">🔒</span>
          <div>
            <h3>Cập nhật mật khẩu mới</h3>
            <p>Nhập mật khẩu hiện tại để xác minh danh tính trước khi đổi</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="profile-form">
          <label className="profile-field">
            <span className="profile-field-label">Mật khẩu hiện tại</span>
            <div className="profile-pw-wrap">
              <input
                type={showPw.current ? 'text' : 'password'}
                placeholder="Nhập mật khẩu hiện tại"
                value={form.currentPassword}
                onChange={(e) =>
                  setForm({ ...form, currentPassword: e.target.value })
                }
                required
              />
              <button
                type="button"
                className="profile-pw-toggle"
                onClick={() =>
                  setShowPw((p) => ({ ...p, current: !p.current }))
                }
              >
                {showPw.current ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
          </label>

          <label className="profile-field">
            <span className="profile-field-label">
              Mật khẩu mới
              {strength.label && (
                <small className={`pw-strength-label is-${strength.tone}`}>
                  {strength.label}
                </small>
              )}
            </span>
            <div className="profile-pw-wrap">
              <input
                type={showPw.next ? 'text' : 'password'}
                placeholder="Tối thiểu 8 ký tự"
                value={form.newPassword}
                onChange={(e) =>
                  setForm({ ...form, newPassword: e.target.value })
                }
                minLength={8}
                required
              />
              <button
                type="button"
                className="profile-pw-toggle"
                onClick={() => setShowPw((p) => ({ ...p, next: !p.next }))}
              >
                {showPw.next ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
            {form.newPassword && (
              <div className="pw-strength-bar">
                {[1, 2, 3, 4].map((step) => (
                  <span
                    key={step}
                    className={
                      step <= strength.score ? `is-${strength.tone}` : ''
                    }
                  />
                ))}
              </div>
            )}
          </label>

          <label className="profile-field">
            <span className="profile-field-label">Xác nhận mật khẩu mới</span>
            <div className="profile-pw-wrap">
              <input
                type={showPw.confirm ? 'text' : 'password'}
                placeholder="Nhập lại mật khẩu mới"
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm({ ...form, confirmPassword: e.target.value })
                }
                required
              />
              <button
                type="button"
                className="profile-pw-toggle"
                onClick={() =>
                  setShowPw((p) => ({ ...p, confirm: !p.confirm }))
                }
              >
                {showPw.confirm ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
          </label>

          <div className="profile-pw-tips">
            <span>• Tối thiểu 8 ký tự</span>
            <span>• Nên gồm chữ hoa, chữ thường, số và ký tự đặc biệt</span>
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}
          {success && <p className="login-success">{success}</p>}

          <button
            className="primary-button profile-submit"
            type="submit"
            disabled={saving}
          >
            {saving ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}
          </button>
        </form>
      </article>
    </section>
  )
}
