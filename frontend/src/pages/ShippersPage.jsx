import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'

const statusOptions = [
  { value: 'AVAILABLE', label: 'Sẵn sàng' },
  { value: 'BUSY', label: 'Đang giao' },
  { value: 'OFFLINE', label: 'Ngoại tuyến' },
  { value: 'SUSPENDED', label: 'Tạm khóa' },
]

export default function ShippersPage() {
  const [shippers, setShippers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [keyword, setKeyword] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    vehicleType: 'Xe máy',
    licensePlate: '',
    workingStatus: 'AVAILABLE',
  })

  async function loadShippers() {
    setError('')
    try {
      const data = await apiRequest('/api/shippers')
      setShippers(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadShippers()
  }, [])

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    if (!q) return shippers
    return shippers.filter(
      (s) =>
        s.shipperCode.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q) ||
        (s.phone || '').includes(q) ||
        (s.licensePlate || '').toLowerCase().includes(q),
    )
  }, [shippers, keyword])

  async function handleCreate(event) {
    event.preventDefault()
    if (saving) return
    setError('')
    setSaving(true)
    try {
      await apiRequest('/api/shippers', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      setForm({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        vehicleType: 'Xe máy',
        licensePlate: '',
        workingStatus: 'AVAILABLE',
      })
      setShowForm(false)
      await loadShippers()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusChange(id, workingStatus) {
    setError('')
    try {
      await apiRequest(`/api/shippers/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ workingStatus }),
      })
      await loadShippers()
    } catch (err) {
      setError(err.message)
    }
  }

  const countBy = (status) =>
    shippers.filter((s) => s.workingStatus === status).length

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>Quản lý shipper</h2>
          <p>Quản lý tài khoản giao hàng và trạng thái hoạt động</p>
        </div>
        <button
          className="primary-button"
          type="button"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? 'Đóng form' : '+ Thêm shipper'}
        </button>
      </div>

      {error && <p role="alert">{error}</p>}

      {showForm && (
        <article className="panel" style={{ marginBottom: 16 }}>
          <h3>Thêm shipper mới</h3>
          <form onSubmit={handleCreate} className="detail-form">
            <div className="order-detail-grid">
              <input
                placeholder="Họ và tên *"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
              <input
                type="email"
                placeholder="Email đăng nhập *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
              <input
                type="tel"
                placeholder="Số điện thoại (10 số) *"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
              <input
                type="password"
                placeholder="Mật khẩu ban đầu (>= 8 ký tự) *"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
              <input
                placeholder="Phương tiện (vd: Xe máy)"
                value={form.vehicleType}
                onChange={(e) =>
                  setForm({ ...form, vehicleType: e.target.value })
                }
              />
              <input
                placeholder="Biển số xe (vd: 59X1-12345)"
                value={form.licensePlate}
                onChange={(e) =>
                  setForm({ ...form, licensePlate: e.target.value })
                }
              />
            </div>
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Đang tạo...' : 'Tạo tài khoản shipper'}
            </button>
          </form>
        </article>
      )}

      <div className="order-tabs">
        <div className="order-tab order-tab--active">
          <span>Tổng shipper</span>
          <strong>{shippers.length}</strong>
        </div>
        <div className="order-tab">
          <span>Sẵn sàng</span>
          <strong>{countBy('AVAILABLE')}</strong>
        </div>
        <div className="order-tab">
          <span>Đang giao</span>
          <strong>{countBy('BUSY')}</strong>
        </div>
        <div className="order-tab">
          <span>Ngoại tuyến</span>
          <strong>{countBy('OFFLINE')}</strong>
        </div>
      </div>

      <article className="orders-panel">
        <div className="order-filters">
          <label className="filter-field filter-field--search">
            <span>Tìm kiếm</span>
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm mã, tên, SĐT hoặc biển số"
            />
          </label>
        </div>

        <div className="orders-table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Mã shipper</th>
                <th>Họ và tên</th>
                <th>Số điện thoại</th>
                <th>Phương tiện</th>
                <th>Biển số</th>
                <th>Đơn đang giữ</th>
                <th>Đã hoàn thành</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong className="tracking-code">{s.shipperCode}</strong>
                  </td>
                  <td>{s.fullName}</td>
                  <td>{s.phone || '-'}</td>
                  <td>{s.vehicleType || '-'}</td>
                  <td>{s.licensePlate || '-'}</td>
                  <td>{s.activeOrders}</td>
                  <td>{s.completedOrders}</td>
                  <td>
                    <select
                      value={s.workingStatus}
                      onChange={(e) => handleStatusChange(s.id, e.target.value)}
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && (
            <div className="empty-orders">
              <h3>Chưa có shipper nào</h3>
              <p>Bấm “+ Thêm shipper” để tạo tài khoản shipper đầu tiên.</p>
            </div>
          )}
        </div>
      </article>
    </section>
  )
}
