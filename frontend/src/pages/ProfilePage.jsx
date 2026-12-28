import { useEffect, useRef, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'

const roleLabels = {
  ADMIN: 'Quản trị viên',
  DISPATCHER: 'Điều phối',
  WAREHOUSE_STAFF: 'Nhân viên kho',
  SHIPPER: 'Shipper',
  CUSTOMER: 'Khách hàng',
}

function getInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'NV'
  return parts
    .slice(-2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

function resizeImageToDataUrl(file, size = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Không đọc được file ảnh.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('File đã chọn không phải ảnh hợp lệ.'))
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        const minSide = Math.min(img.width, img.height)
        const sx = (img.width - minSide) / 2
        const sy = (img.height - minSide) / 2
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, size, size)
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', 0.86))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

export default function ProfilePage({ onProfileUpdated }) {
  const fileInputRef = useRef(null)
  const [profile, setProfile] = useState({
    fullName: '',
    email: '',
    phone: '',
    avatarUrl: null,
    companyName: '',
    defaultAddress: '',
    roles: [],
    needsPhone: false,
  })
  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingAvatar, setSavingAvatar] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')

  useEffect(() => {
    apiRequest('/api/profile')
      .then((data) => {
        const next = {
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phone || '',
          avatarUrl: data.avatarUrl || null,
          companyName: data.companyName || '',
          defaultAddress: data.defaultAddress || '',
          roles: data.roles || [],
          needsPhone: Boolean(data.needsPhone),
        }
        setProfile(next)
        onProfileUpdated?.({
          name: next.fullName,
          phone: next.phone,
          avatarUrl: next.avatarUrl,
        })
      })
      .catch((err) => setProfileError(err.message))
      .finally(() => setLoading(false))
  }, [])

  async function handlePickAvatar(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setProfileError('')
    setProfileSuccess('')

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setProfileError('Vui lòng chọn ảnh định dạng JPG, PNG hoặc WebP.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError('Vui lòng chọn ảnh dung lượng dưới 5 MB.')
      return
    }

    setSavingAvatar(true)
    try {
      const dataUrl = await resizeImageToDataUrl(file, 256)
      const res = await apiRequest('/api/profile/avatar', {
        method: 'PUT',
        body: JSON.stringify({ avatarUrl: dataUrl }),
      })
      setProfile((prev) => ({ ...prev, avatarUrl: res.avatarUrl || null }))
      onProfileUpdated?.({ avatarUrl: res.avatarUrl || null })
      setProfileSuccess('Đã cập nhật ảnh đại diện thành công.')
    } catch (err) {
      setProfileError(err.message)
    } finally {
      setSavingAvatar(false)
    }
  }

  async function handleRemoveAvatar() {
    if (savingAvatar || !profile.avatarUrl) return
    setProfileError('')
    setProfileSuccess('')
    setSavingAvatar(true)
    try {
      await apiRequest('/api/profile/avatar', {
        method: 'PUT',
        body: JSON.stringify({ avatarUrl: null }),
      })
      setProfile((prev) => ({ ...prev, avatarUrl: null }))
      onProfileUpdated?.({ avatarUrl: null })
      setProfileSuccess('Đã gỡ ảnh đại diện.')
    } catch (err) {
      setProfileError(err.message)
    } finally {
      setSavingAvatar(false)
    }
  }

  async function handleSaveProfile(event) {
    event.preventDefault()
    if (savingProfile) return
    setProfileError('')
    setProfileSuccess('')

    if (!/^0\d{9}$/.test(profile.phone.trim())) {
      setProfileError(
        'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.',
      )
      return
    }

    setSavingProfile(true)
    try {
      const updated = await apiRequest('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: profile.fullName.trim(),
          phone: profile.phone.trim(),
          companyName: profile.companyName.trim() || null,
          defaultAddress: profile.defaultAddress.trim() || null,
        }),
      })
      setProfile((prev) => ({
        ...prev,
        fullName: updated.fullName,
        phone: updated.phone || '',
        avatarUrl: updated.avatarUrl || prev.avatarUrl,
        companyName: updated.companyName || '',
        defaultAddress: updated.defaultAddress || '',
        needsPhone: false,
      }))
      onProfileUpdated?.({
        name: updated.fullName,
        phone: updated.phone,
        avatarUrl: updated.avatarUrl || null,
      })
      setProfileSuccess('Đã cập nhật thông tin cá nhân thành công.')
    } catch (err) {
      setProfileError(err.message)
    } finally {
      setSavingProfile(false)
    }
  }

  if (loading) {
    return (
      <section className="profile-page profile-page--narrow">
        <div className="panel profile-loading">
          <div className="profile-skeleton profile-skeleton--hero" />
          <div className="profile-skeleton" />
        </div>
      </section>
    )
  }

  return (
    <section className="profile-page profile-page--narrow">
      <article className="profile-hero">
        <div className="profile-hero-banner" />
        <div className="profile-hero-body">
          <div className="profile-avatar-wrap">
            <div className="profile-avatar">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName || 'Avatar'}
                  className="avatar-photo"
                />
              ) : (
                getInitials(profile.fullName)
              )}
            </div>
            <button
              type="button"
              className="profile-avatar-btn"
              title="Đổi ảnh đại diện"
              aria-label="Đổi ảnh đại diện"
              disabled={savingAvatar}
              onClick={() => fileInputRef.current?.click()}
            >
              {savingAvatar ? '…' : '📷'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handlePickAvatar}
            />
          </div>

          <div className="profile-hero-info">
            <div className="profile-hero-name-row">
              <h2>{profile.fullName || 'Tài khoản HN Express'}</h2>
              <span
                className={`profile-phone-badge ${profile.needsPhone ? 'is-missing' : 'is-ready'}`}
              >
                {profile.needsPhone
                  ? '⚠ Chưa cập nhật SĐT'
                  : '✓ Đã xác minh SĐT'}
              </span>
            </div>
            <p className="profile-hero-email">{profile.email}</p>
            <div className="profile-hero-meta">
              {profile.roles.length > 0 && (
                <div className="role-chips">
                  {profile.roles.map((code) => (
                    <span
                      key={code}
                      className={`role-chip role-chip--${code.toLowerCase()}`}
                    >
                      {roleLabels[code] || code}
                    </span>
                  ))}
                </div>
              )}
              <div className="profile-avatar-actions">
                <button
                  type="button"
                  className="profile-link-btn"
                  disabled={savingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {savingAvatar ? 'Đang tải ảnh...' : 'Tải ảnh đại diện'}
                </button>
                {profile.avatarUrl && (
                  <button
                    type="button"
                    className="profile-link-btn is-danger"
                    disabled={savingAvatar}
                    onClick={handleRemoveAvatar}
                  >
                    Gỡ ảnh
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </article>

      {profile.needsPhone && (
        <div className="profile-alert" role="alert">
          <span className="profile-alert-icon">!</span>
          <div>
            <strong>Cần bổ sung số điện thoại trước khi đặt hàng</strong>
            <p>
              Hãy nhập số điện thoại 10 chữ số (bắt đầu bằng 0) ở mục bên dưới
              và nhấn Lưu thông tin.
            </p>
          </div>
        </div>
      )}

      <article className="panel profile-card">
        <div className="profile-card-head">
          <span className="profile-card-icon profile-card-icon--blue">♙</span>
          <div>
            <h3>Thông tin cá nhân</h3>
            <p>Ảnh JPG, PNG, WebP được tự động cắt vuông và tối ưu khi tải lên</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="profile-form">
          <label className="profile-field">
            <span className="profile-field-label">
              Email đăng nhập <small>Cố định</small>
            </span>
            <input
              type="email"
              value={profile.email}
              disabled
              className="is-disabled"
            />
          </label>

          <div className="profile-row-2">
            <label className="profile-field">
              <span className="profile-field-label">Họ và tên</span>
              <input
                type="text"
                placeholder="Nhập họ và tên"
                value={profile.fullName}
                onChange={(e) =>
                  setProfile({ ...profile, fullName: e.target.value })
                }
                required
              />
            </label>

            <label className="profile-field">
              <span className="profile-field-label">
                Số điện thoại <em className="required-mark">*</em>
              </span>
              <input
                type="tel"
                placeholder="0901234567"
                value={profile.phone}
                onChange={(e) =>
                  setProfile({ ...profile, phone: e.target.value })
                }
                required
              />
            </label>
          </div>

          <label className="profile-field">
            <span className="profile-field-label">
              Tên shop / công ty <small>Tùy chọn</small>
            </span>
            <input
              type="text"
              placeholder="Ví dụ: Shop Thời Trang HN"
              value={profile.companyName}
              onChange={(e) =>
                setProfile({ ...profile, companyName: e.target.value })
              }
            />
          </label>

          <label className="profile-field">
            <span className="profile-field-label">
              Địa chỉ gửi hàng mặc định <small>Tùy chọn</small>
            </span>
            <input
              type="text"
              placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
              value={profile.defaultAddress}
              onChange={(e) =>
                setProfile({ ...profile, defaultAddress: e.target.value })
              }
            />
          </label>

          {profileError && (
            <p className="login-error" role="alert">
              {profileError}
            </p>
          )}
          {profileSuccess && (
            <p className="login-success">{profileSuccess}</p>
          )}

          <button
            className="primary-button profile-submit"
            type="submit"
            disabled={savingProfile}
          >
            {savingProfile ? 'Đang lưu thay đổi...' : 'Lưu thông tin'}
          </button>
        </form>
      </article>
    </section>
  )
}
