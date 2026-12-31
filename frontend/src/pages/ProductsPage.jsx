import { useEffect, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'
import { useI18n } from '../i18n/I18nContext.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'

const EMPTY_FORM = {
  id: null,
  skuCode: '',
  name: '',
  weightKg: '0.5',
  lengthCm: '',
  widthCm: '',
  heightCm: '',
  declaredValue: '0',
  defaultCod: '0',
  note: '',
}

function formatVnd(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} ₫`
}

function formatVndInput(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  return digits ? Number(digits).toLocaleString('vi-VN') : ''
}

function parseVndInput(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  return digits ? Number(digits) : 0
}

export default function ProductsPage({ user }) {
  const { lang } = useI18n()
  const isEn = lang === 'en'
  const isStaff = (user?.roles || []).some((r) =>
    ['ADMIN', 'DISPATCHER', 'WAREHOUSE_STAFF'].includes(r),
  )

  const [items, setItems] = useState([])
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  async function loadProducts(q = keyword) {
    setLoading(true)
    setError('')
    try {
      const url = q.trim()
        ? `/api/products?q=${encodeURIComponent(q.trim())}`
        : '/api/products'
      const data = await apiRequest(url)
      setItems(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts('')
  }, [])

  function openCreate() {
    setForm(EMPTY_FORM)
    setShowForm(true)
    setError('')
    setNotice('')
  }

  function openEdit(item) {
    setForm({
      id: item.id,
      skuCode: item.skuCode,
      name: item.name,
      weightKg: String(item.weightKg ?? 0.5),
      lengthCm: item.lengthCm ?? '',
      widthCm: item.widthCm ?? '',
      heightCm: item.heightCm ?? '',
      declaredValue: String(Math.round(Number(item.declaredValue || 0))),
      defaultCod: String(Math.round(Number(item.defaultCod || 0))),
      note: item.note || '',
    })
    setShowForm(true)
    setError('')
    setNotice('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    setNotice('')

    const payload = {
      skuCode: form.skuCode.trim(),
      name: form.name.trim(),
      weightKg: Number(form.weightKg) || 0.5,
      lengthCm: form.lengthCm === '' ? null : Number(form.lengthCm),
      widthCm: form.widthCm === '' ? null : Number(form.widthCm),
      heightCm: form.heightCm === '' ? null : Number(form.heightCm),
      declaredValue: parseVndInput(form.declaredValue),
      defaultCod: parseVndInput(form.defaultCod),
      note: form.note.trim(),
    }

    try {
      if (form.id) {
        await apiRequest(`/api/products/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        setNotice(isEn ? 'Product updated.' : 'Đã cập nhật sản phẩm.')
      } else {
        await apiRequest('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setNotice(isEn ? 'Product added.' : 'Đã thêm sản phẩm mới.')
      }
      setShowForm(false)
      setForm(EMPTY_FORM)
      await loadProducts()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  function handleDelete(item) {
    setConfirmDelete(item)
  }

  async function confirmDeleteProduct() {
    if (!confirmDelete) return
    const item = confirmDelete
    setError('')
    try {
      await apiRequest(`/api/products/${item.id}`, { method: 'DELETE' })
      setNotice(isEn ? 'Product deleted.' : 'Đã xóa sản phẩm.')
      setConfirmDelete(null)
      await loadProducts()
    } catch (err) {
      setError(err.message)
      setConfirmDelete(null)
    }
  }

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>{isEn ? 'Product Catalog (SKU)' : 'Danh mục sản phẩm (SKU)'}</h2>
          <p>
            {isEn
              ? 'Save item dimensions and value once to auto-fill inside Create Order.'
              : 'Lưu sẵn tên, trọng lượng, kích thước và giá trị hàng để chọn 1 click khi tạo đơn.'}
          </p>
        </div>
        <button className="primary-button" type="button" onClick={openCreate}>
          {isEn ? '+ Add Product' : '+ Thêm sản phẩm'}
        </button>
      </div>

      {error && <p className="login-error" role="alert">{error}</p>}
      {notice && (
        <p style={{ color: '#0f766e', background: '#f0fdfa', border: '1px solid #99f6e4', padding: '10px 14px', borderRadius: 10 }}>
          {notice}
        </p>
      )}

      {showForm && (
        <article className="panel" style={{ marginBottom: 16 }}>
          <h3>
            {form.id
              ? isEn ? 'Edit product' : 'Chỉnh sửa sản phẩm'
              : isEn ? 'Add new SKU' : 'Thêm sản phẩm mới'}
          </h3>
          <form onSubmit={handleSubmit} className="detail-form">
            <div className="order-detail-grid">
              <label className="filter-field">
                <span>{isEn ? 'SKU Code *' : 'Mã SKU *'}</span>
                <input
                  value={form.skuCode}
                  onChange={(e) => setForm({ ...form, skuCode: e.target.value })}
                  placeholder="AO-THUN-M"
                  required
                />
              </label>
              <label className="filter-field">
                <span>{isEn ? 'Product Name *' : 'Tên sản phẩm *'}</span>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={isEn ? 'Cotton T-shirt size M' : 'Áo thun cotton size M'}
                  required
                />
              </label>
              <label className="filter-field">
                <span>{isEn ? 'Weight (kg) *' : 'Trọng lượng (kg) *'}</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={form.weightKg}
                  onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                  required
                />
              </label>
              <label className="filter-field">
                <span>{isEn ? 'Length / Width / Height (cm)' : 'Dài / Rộng / Cao (cm)'}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="number"
                    placeholder="D"
                    style={{ flex: 1, minWidth: 0 }}
                    value={form.lengthCm}
                    onChange={(e) => setForm({ ...form, lengthCm: e.target.value })}
                  />
                  <input
                    type="number"
                    placeholder="R"
                    style={{ flex: 1, minWidth: 0 }}
                    value={form.widthCm}
                    onChange={(e) => setForm({ ...form, widthCm: e.target.value })}
                  />
                  <input
                    type="number"
                    placeholder="C"
                    style={{ flex: 1, minWidth: 0 }}
                    value={form.heightCm}
                    onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
                  />
                </div>
              </label>
              <label className="filter-field">
                <span>{isEn ? 'Declared Value (₫)' : 'Giá trị khai báo (₫)'}</span>
                <input
                  inputMode="numeric"
                  value={formatVndInput(form.declaredValue)}
                  onChange={(e) =>
                    setForm({ ...form, declaredValue: e.target.value.replace(/\D/g, '') })
                  }
                  placeholder="0"
                />
              </label>
              <label className="filter-field">
                <span>{isEn ? 'Default COD (₫)' : 'COD mặc định (₫)'}</span>
                <input
                  inputMode="numeric"
                  value={formatVndInput(form.defaultCod)}
                  onChange={(e) =>
                    setForm({ ...form, defaultCod: e.target.value.replace(/\D/g, '') })
                  }
                  placeholder="0"
                />
              </label>
              <label className="filter-field" style={{ gridColumn: '1 / -1' }}>
                <span>{isEn ? 'Note' : 'Ghi chú'}</span>
                <input
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder={isEn ? 'Fragile, keep dry...' : 'Hàng dễ vỡ, cho xem hàng...'}
                />
              </label>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="primary-button" type="submit" disabled={saving}>
                {saving
                  ? isEn ? 'Saving...' : 'Đang lưu...'
                  : isEn ? 'Save product' : 'Lưu sản phẩm'}
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={() => setShowForm(false)}
              >
                {isEn ? 'Cancel' : 'Hủy'}
              </button>
            </div>
          </form>
        </article>
      )}

      <article className="orders-panel">
        <form
          className="order-filters"
          onSubmit={(e) => {
            e.preventDefault()
            loadProducts(keyword)
          }}
        >
          <label className="filter-field filter-field--search">
            <span>{isEn ? 'Search SKU / Name' : 'Tìm mã SKU / Tên hàng'}</span>
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={isEn ? 'Type SKU or product name...' : 'Nhập mã SKU hoặc tên sản phẩm...'}
            />
          </label>
          <button className="primary-button" type="submit">
            {isEn ? 'Search' : 'Tìm kiếm'}
          </button>
        </form>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>{isEn ? 'Product Name' : 'Tên sản phẩm'}</th>
                {isStaff && <th>Shop</th>}
                <th>{isEn ? 'Weight' : 'Trọng lượng'}</th>
                <th>{isEn ? 'Size (cm)' : 'Kích thước (cm)'}</th>
                <th>{isEn ? 'Declared' : 'Khai giá'}</th>
                <th>{isEn ? 'Default COD' : 'COD mặc định'}</th>
                <th>{isEn ? 'Actions' : 'Thao tác'}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td><strong className="tracking-code">{item.skuCode}</strong></td>
                  <td>
                    <strong>{item.name}</strong>
                    {item.note && <div style={{ fontSize: 12, color: '#64748b' }}>{item.note}</div>}
                  </td>
                  {isStaff && <td>{item.ownerName}</td>}
                  <td>{Number(item.weightKg)} kg</td>
                  <td>
                    {item.lengthCm && item.widthCm && item.heightCm
                      ? `${Number(item.lengthCm)}×${Number(item.widthCm)}×${Number(item.heightCm)}`
                      : '-'}
                  </td>
                  <td>{formatVnd(item.declaredValue)}</td>
                  <td>{formatVnd(item.defaultCod)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="secondary-button" onClick={() => openEdit(item)}>
                        {isEn ? 'Edit' : 'Sửa'}
                      </button>
                      <button type="button" className="secondary-button" onClick={() => handleDelete(item)}>
                        {isEn ? 'Delete' : 'Xóa'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && items.length === 0 && (
            <div className="empty-orders">
              <h3>{isEn ? 'No products saved yet' : 'Chưa có sản phẩm nào'}</h3>
              <p>
                {isEn
                  ? 'Add frequently shipped items to auto-fill order creation.'
                  : 'Thêm các mặt hàng hay gửi để tạo đơn nhanh gấp 5 lần.'}
              </p>
            </div>
          )}
        </div>
      </article>

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title={isEn ? 'Delete product?' : 'Xóa sản phẩm?'}
        message={
          confirmDelete
            ? isEn
              ? `Remove ${confirmDelete.skuCode} - ${confirmDelete.name} from your SKU catalog?`
              : `Xóa sản phẩm ${confirmDelete.skuCode} - ${confirmDelete.name} khỏi danh mục SKU?`
            : ''
        }
        confirmText={isEn ? 'Delete' : 'Xóa'}
        cancelText={isEn ? 'Cancel' : 'Hủy'}
        danger
        onCancel={() => setConfirmDelete(null)}
        onConfirm={confirmDeleteProduct}
      />
    </section>
  )
}
