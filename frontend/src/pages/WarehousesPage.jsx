import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'

const typeLabels = {
  POST_OFFICE: 'Bưu cục',
  ORIGIN_HUB: 'Kho nguồn',
  TRANSIT_HUB: 'Trung chuyển',
  DESTINATION_HUB: 'Kho đích',
}

export default function WarehousesPage({ user }) {
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [keyword, setKeyword] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [scanWarehouseId, setScanWarehouseId] = useState('')
  const [scanTracking, setScanTracking] = useState('')
  const [scanNote, setScanNote] = useState('')
  const [scanning, setScanning] = useState(false)
  const [form, setForm] = useState({
    code: '',
    name: '',
    warehouseType: 'TRANSIT_HUB',
    province: '',
    district: '',
    ward: '',
    addressLine: '',
    phone: '',
  })

  const roles = user?.roles || []
  const isAdmin = roles.includes('ADMIN')

  async function loadWarehouses() {
    setError('')
    try {
      const data = await apiRequest('/api/warehouses')
      setWarehouses(data)
      if (!scanWarehouseId && data.length > 0) {
        const firstActive = data.find((w) => w.isActive) || data[0]
        setScanWarehouseId(String(firstActive.id))
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadWarehouses()
  }, [])

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    if (!q) return warehouses
    return warehouses.filter(
      (w) =>
        w.code.toLowerCase().includes(q) ||
        w.name.toLowerCase().includes(q) ||
        w.province.toLowerCase().includes(q) ||
        w.district.toLowerCase().includes(q),
    )
  }, [warehouses, keyword])

  async function handleCreate(event) {
    event.preventDefault()
    if (saving) return
    setError('')
    setNotice('')
    setSaving(true)
    try {
      await apiRequest('/api/warehouses', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      setForm({
        code: '',
        name: '',
        warehouseType: 'TRANSIT_HUB',
        province: '',
        district: '',
        ward: '',
        addressLine: '',
        phone: '',
      })
      setShowForm(false)
      setNotice('Đã thêm kho / bưu cục mới.')
      await loadWarehouses()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(warehouse) {
    setError('')
    setNotice('')
    try {
      await apiRequest(`/api/warehouses/${warehouse.id}/status`, {
        method: 'POST',
        body: JSON.stringify({ isActive: !warehouse.isActive }),
      })
      await loadWarehouses()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleScan(action) {
    if (scanning) return
    if (!scanWarehouseId || !scanTracking.trim()) {
      setError('Vui lòng chọn kho và nhập mã vận đơn.')
      return
    }
    setError('')
    setNotice('')
    setScanning(true)
    try {
      const result = await apiRequest('/api/warehouses/scan', {
        method: 'POST',
        body: JSON.stringify({
          warehouseId: Number(scanWarehouseId),
          trackingNumber: scanTracking.trim(),
          action,
          note: scanNote.trim(),
        }),
      })
      setNotice(result.message)
      setScanTracking('')
      setScanNote('')
      await loadWarehouses()
    } catch (err) {
      setError(err.message)
    } finally {
      setScanning(false)
    }
  }

  const totalInStock = warehouses.reduce((s, w) => s + (w.inStockCount || 0), 0)
  const totalInbound = warehouses.reduce((s, w) => s + (w.inboundToday || 0), 0)
  const totalOutbound = warehouses.reduce((s, w) => s + (w.outboundToday || 0), 0)
  const activeCount = warehouses.filter((w) => w.isActive).length

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>Kho / Bưu cục</h2>
          <p>Quản lý điểm vận hành và quét nhập / xuất kho trung chuyển kiểu J&amp;T</p>
        </div>
        {isAdmin && (
          <button
            className="primary-button"
            type="button"
            onClick={() => setShowForm((v) => !v)}
          >
            {showForm ? 'Đóng form' : '+ Thêm kho'}
          </button>
        )}
      </div>

      {error && <p role="alert">{error}</p>}
      {notice && <p role="status" style={{ color: '#15803d', fontWeight: 600 }}>{notice}</p>}

      <article className="panel" style={{ marginBottom: 16 }}>
        <h3>Quét mã Nhập / Xuất kho nhanh</h3>
        <div className="order-filters" style={{ marginTop: 10 }}>
          <label className="filter-field">
            <span>Kho / Bưu cục</span>
            <select
              value={scanWarehouseId}
              onChange={(e) => setScanWarehouseId(e.target.value)}
            >
              {warehouses
                .filter((w) => w.isActive)
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} — {w.name} ({typeLabels[w.warehouseType] || w.warehouseType})
                  </option>
                ))}
            </select>
          </label>
          <label className="filter-field filter-field--search">
            <span>Mã vận đơn</span>
            <input
              value={scanTracking}
              onChange={(e) => setScanTracking(e.target.value)}
              placeholder="Ví dụ: HNX26122157F0FE"
            />
          </label>
          <label className="filter-field">
            <span>Ghi chú (tùy chọn)</span>
            <input
              value={scanNote}
              onChange={(e) => setScanNote(e.target.value)}
              placeholder="Ghi chú quét kho"
            />
          </label>
          <div className="filter-actions">
            <button
              type="button"
              className="primary-button"
              disabled={scanning}
              onClick={() => handleScan('CHECK_IN')}
            >
              ↓ Nhập kho
            </button>
            <button
              type="button"
              className="secondary-button"
              disabled={scanning}
              onClick={() => handleScan('CHECK_OUT')}
            >
              ↑ Xuất kho
            </button>
          </div>
        </div>
      </article>

      {isAdmin && showForm && (
        <article className="panel" style={{ marginBottom: 16 }}>
          <h3>Thêm kho / Bưu cục mới</h3>
          <form onSubmit={handleCreate} className="detail-form">
            <div className="order-detail-grid">
              <input
                placeholder="Mã kho (vd: HN-01, DN-01) *"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                required
              />
              <input
                placeholder="Tên kho / bưu cục *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <select
                value={form.warehouseType}
                onChange={(e) => setForm({ ...form, warehouseType: e.target.value })}
              >
                <option value="POST_OFFICE">Bưu cục (POST_OFFICE)</option>
                <option value="ORIGIN_HUB">Kho nguồn (ORIGIN_HUB)</option>
                <option value="TRANSIT_HUB">Kho trung chuyển (TRANSIT_HUB)</option>
                <option value="DESTINATION_HUB">Kho đích (DESTINATION_HUB)</option>
              </select>
              <input
                placeholder="Số điện thoại kho"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <input
                placeholder="Tỉnh / Thành phố *"
                value={form.province}
                onChange={(e) => setForm({ ...form, province: e.target.value })}
                required
              />
              <input
                placeholder="Quận / Huyện *"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                required
              />
              <input
                placeholder="Phường / Xã"
                value={form.ward}
                onChange={(e) => setForm({ ...form, ward: e.target.value })}
              />
              <input
                placeholder="Địa chỉ cụ thể *"
                value={form.addressLine}
                onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
                required
              />
            </div>
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Tạo kho / bưu cục'}
            </button>
          </form>
        </article>
      )}

      <div className="order-tabs">
        <div className="order-tab order-tab--active">
          <span>Tổng kho / bưu cục</span>
          <strong>{warehouses.length}</strong>
        </div>
        <div className="order-tab">
          <span>Đang hoạt động</span>
          <strong>{activeCount}</strong>
        </div>
        <div className="order-tab">
          <span>Đơn trong kho</span>
          <strong>{totalInStock}</strong>
        </div>
        <div className="order-tab">
          <span>Nhập hôm nay</span>
          <strong>{totalInbound}</strong>
        </div>
        <div className="order-tab">
          <span>Xuất hôm nay</span>
          <strong>{totalOutbound}</strong>
        </div>
      </div>

      <article className="orders-panel">
        <div className="order-filters">
          <label className="filter-field filter-field--search">
            <span>Tìm kiếm</span>
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm mã kho, tên kho hoặc tỉnh/huyện"
            />
          </label>
        </div>

        <div className="orders-table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Mã kho</th>
                <th>Tên kho / Bưu cục</th>
                <th>Loại</th>
                <th>Khu vực</th>
                <th>Tồn kho</th>
                <th>Nhập hôm nay</th>
                <th>Xuất hôm nay</th>
                <th>Trạng thái</th>
                {isAdmin && <th>Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((w) => (
                <tr key={w.id}>
                  <td>
                    <strong className="tracking-code">{w.code}</strong>
                  </td>
                  <td>{w.name}</td>
                  <td>{typeLabels[w.warehouseType] || w.warehouseType}</td>
                  <td>
                    {w.district}, {w.province}
                  </td>
                  <td>{w.inStockCount}</td>
                  <td>{w.inboundToday}</td>
                  <td>{w.outboundToday}</td>
                  <td>
                    <span className={`status-badge ${w.isActive ? 'status-DELIVERED' : 'status-CANCELLED'}`}>
                      {w.isActive ? 'Hoạt động' : 'Tạm ngừng'}
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => handleToggleStatus(w)}
                      >
                        {w.isActive ? 'Tạm ngừng' : 'Mở lại'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && (
            <div className="empty-orders">
              <h3>Chưa có kho / bưu cục nào</h3>
              <p>Bấm “+ Thêm kho” để khai báo điểm vận hành đầu tiên.</p>
            </div>
          )}
        </div>
      </article>
    </section>
  )
}
