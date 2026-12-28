import { useEffect, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'

const roleLabels = {
  ADMIN: 'Quản trị viên',
  DISPATCHER: 'Điều phối',
  WAREHOUSE_STAFF: 'Nhân viên kho',
  SHIPPER: 'Shipper',
  CUSTOMER: 'Khách hàng',
}

function formatDateTime(value) {
  if (!value) return 'Chưa đăng nhập'
  const date = new Date(value.endsWith('Z') ? value : `${value}Z`)
  return date.toLocaleString('vi-VN')
}

export default function UsersPage({ user }) {
  const isAdmin = (user?.roles || []).includes('ADMIN')
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [keyword, setKeyword] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [editingRoles, setEditingRoles] = useState([])
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    roleCodes: ['DISPATCHER'],
  })

  async function loadData(kw = keyword, rf = roleFilter) {
    setError('')
    try {
      const params = new URLSearchParams()
      if (kw.trim()) params.set('keyword', kw.trim())
      if (rf) params.set('role', rf)
      const qs = params.toString()

      const [userList, roleList] = await Promise.all([
        apiRequest(`/api/admin/users${qs ? `?${qs}` : ''}`),
        apiRequest('/api/admin/users/roles'),
      ])
      setUsers(userList)
      setRoles(roleList)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAdmin) loadData()
    else setLoading(false)
  }, [isAdmin])

  function toggleRoleInList(list, code) {
    return list.includes(code)
      ? list.filter((c) => c !== code)
      : [...list, code]
  }

  async function handleSearch(event) {
    event.preventDefault()
    await loadData(keyword, roleFilter)
  }

  async function handleCreate(event) {
    event.preventDefault()
    if (saving) return
    setError('')
    setNotice('')

    if (form.roleCodes.length === 0) {
      setError('Vui lòng chọn ít nhất 1 vai trò.')
      return
    }

    setSaving(true)
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          phone: form.phone.trim() || null,
        }),
      })
      setForm({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        roleCodes: ['DISPATCHER'],
      })
      setShowForm(false)
      setNotice('Đã tạo tài khoản và phân quyền thành công.')
      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveRoles() {
    if (!editingUser || saving) return
    setError('')
    setNotice('')

    if (editingRoles.length === 0) {
      setError('Mỗi tài khoản phải có ít nhất 1 vai trò.')
      return
    }

    setSaving(true)
    try {
      await apiRequest(`/api/admin/users/${editingUser.id}/roles`, {
        method: 'PUT',
        body: JSON.stringify({ roleCodes: editingRoles }),
      })
      setEditingUser(null)
      setNotice('Đã cập nhật vai trò tài khoản.')
      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(target) {
    setError('')
    setNotice('')
    try {
      await apiRequest(`/api/admin/users/${target.id}/status`, {
        method: 'POST',
        body: JSON.stringify({ isActive: !target.isActive }),
      })
      setNotice(
        target.isActive
          ? `Đã khóa tài khoản ${target.email}.`
          : `Đã mở khóa tài khoản ${target.email}.`,
      )
      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  if (!isAdmin) {
    return (
      <section className="orders-page">
        <article className="panel">
          <h3>Không có quyền truy cập</h3>
          <p>
            Chỉ tài khoản Quản trị viên (ADMIN) mới được quản lý tài khoản và
            phân quyền.
          </p>
        </article>
      </section>
    )
  }

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>Tài khoản & Phân quyền</h2>
          <p>Tạo tài khoản nhân viên, gán vai trò và khóa/mở khóa tài khoản</p>
        </div>
        <button
          className="primary-button"
          type="button"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? 'Đóng form' : '+ Thêm tài khoản'}
        </button>
      </div>

      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}
      {notice && <p className="login-success">{notice}</p>}

      {showForm && (
        <article className="panel" style={{ marginBottom: 16 }}>
          <h3>Tạo tài khoản mới</h3>
          <form onSubmit={handleCreate} className="detail-form">
            <input
              type="text"
              placeholder="Họ và tên"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
            <input
              type="email"
              placeholder="Email đăng nhập"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <input
              type="tel"
              placeholder="Số điện thoại (tùy chọn)"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <input
              type="password"
              placeholder="Mật khẩu (tối thiểu 8 ký tự)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              minLength={8}
              required
            />

            <div className="role-checkbox-grid">
              {roles.map((r) => (
                <label key={r.code} className="role-checkbox">
                  <input
                    type="checkbox"
                    checked={form.roleCodes.includes(r.code)}
                    onChange={() =>
                      setForm({
                        ...form,
                        roleCodes: toggleRoleInList(form.roleCodes, r.code),
                      })
                    }
                  />
                  <span>{roleLabels[r.code] || r.name}</span>
                </label>
              ))}
            </div>

            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Đang tạo...' : 'Tạo tài khoản'}
            </button>
          </form>
        </article>
      )}

      <article className="panel">
        <form onSubmit={handleSearch} className="users-toolbar">
          <input
            type="text"
            placeholder="Tìm theo tên, email hoặc SĐT..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value)
              loadData(keyword, e.target.value)
            }}
          >
            <option value="">Tất cả vai trò</option>
            {roles.map((r) => (
              <option key={r.code} value={r.code}>
                {roleLabels[r.code] || r.name}
              </option>
            ))}
          </select>
          <button className="secondary-button" type="submit">
            Tìm kiếm
          </button>
        </form>

        {loading ? (
          <p>Đang tải danh sách tài khoản...</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Họ tên</th>
                  <th>Email / SĐT</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th>Đăng nhập cuối</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center' }}>
                      Không tìm thấy tài khoản phù hợp.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = Number(u.id) === Number(user?.id)
                    return (
                      <tr key={u.id}>
                        <td>
                          <strong>{u.fullName}</strong>
                          {isSelf && <small className="self-tag"> (Bạn)</small>}
                        </td>
                        <td>
                          <div>{u.email}</div>
                          <small>{u.phone || 'Chưa có SĐT'}</small>
                        </td>
                        <td>
                          <div className="role-chips">
                            {u.roles.map((code) => (
                              <span
                                key={code}
                                className={`role-chip role-chip--${code.toLowerCase()}`}
                              >
                                {roleLabels[code] || code}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`user-state ${u.isActive ? 'is-active' : 'is-locked'}`}
                          >
                            {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                          </span>
                        </td>
                        <td>{formatDateTime(u.lastLoginAtUtc)}</td>
                        <td>
                          <div className="user-actions">
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() => {
                                setEditingUser(u)
                                setEditingRoles([...u.roles])
                              }}
                            >
                              Phân quyền
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                className="secondary-button"
                                onClick={() => handleToggleStatus(u)}
                              >
                                {u.isActive ? 'Khóa' : 'Mở khóa'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {editingUser && (
        <div className="user-modal-backdrop" role="dialog" aria-modal="true">
          <div className="user-modal">
            <h3>Phân quyền cho {editingUser.fullName}</h3>
            <p>{editingUser.email}</p>
            <div className="role-checkbox-grid">
              {roles.map((r) => (
                <label key={r.code} className="role-checkbox">
                  <input
                    type="checkbox"
                    checked={editingRoles.includes(r.code)}
                    onChange={() =>
                      setEditingRoles(toggleRoleInList(editingRoles, r.code))
                    }
                  />
                  <span>{roleLabels[r.code] || r.name}</span>
                </label>
              ))}
            </div>
            <div className="user-actions" style={{ marginTop: 16 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setEditingUser(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={saving}
                onClick={handleSaveRoles}
              >
                {saving ? 'Đang lưu...' : 'Lưu vai trò'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
