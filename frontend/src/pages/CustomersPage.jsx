import { useEffect, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'

export default function CustomersPage({ user }) {
  const isStaff = (user?.roles || []).some((r) =>
    ['ADMIN', 'DISPATCHER', 'WAREHOUSE_STAFF'].includes(r),
  )
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [keyword, setKeyword] = useState('')

  async function loadCustomers(kw = keyword) {
    setError('')
    try {
      const qs = kw.trim() ? `?keyword=${encodeURIComponent(kw.trim())}` : ''
      const data = await apiRequest(`/api/customers${qs}`)
      setCustomers(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isStaff) loadCustomers('')
    else setLoading(false)
  }, [isStaff])

  async function handleSearch(event) {
    event.preventDefault()
    await loadCustomers(keyword)
  }

  if (!isStaff) {
    return (
      <section className="orders-page">
        <article className="panel">
          <h3>Không có quyền truy cập</h3>
          <p>Trang Quản lý khách hàng chỉ dành cho nhân viên vận hành.</p>
        </article>
      </section>
    )
  }

  const activeCount = customers.filter((c) => c.isActive).length
  const totalOrders = customers.reduce((sum, c) => sum + c.orderCount, 0)
  const totalCod = customers.reduce((sum, c) => sum + Number(c.totalCod), 0)

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>Quản lý khách hàng</h2>
          <p>Danh sách khách gửi hàng thực tế, tổng đơn và tổng tiền COD</p>
        </div>
      </div>

      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}

      <div className="dispatch-stats" style={{ marginBottom: 16 }}>
        <article>
          <span className="dispatch-stat-icon blue">♧</span>
          <div>
            <small>Tổng khách hàng</small>
            <strong>{customers.length}</strong>
          </div>
          <em>dữ liệu thật</em>
        </article>
        <article>
          <span className="dispatch-stat-icon green">✓</span>
          <div>
            <small>Đang hoạt động</small>
            <strong>{activeCount}</strong>
          </div>
          <em>tài khoản mở</em>
        </article>
        <article>
          <span className="dispatch-stat-icon purple">▤</span>
          <div>
            <small>Tổng đơn đã gửi</small>
            <strong>{totalOrders}</strong>
          </div>
          <em>từ MySQL</em>
        </article>
        <article>
          <span className="dispatch-stat-icon orange">₫</span>
          <div>
            <small>Tổng COD phát sinh</small>
            <strong>{totalCod.toLocaleString('vi-VN')} ₫</strong>
          </div>
          <em>tất cả đơn</em>
        </article>
      </div>

      <article className="panel">
        <form onSubmit={handleSearch} className="users-toolbar">
          <input
            type="text"
            placeholder="Tìm theo mã KH, họ tên, tên shop, email hoặc SĐT..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button className="secondary-button" type="submit">
            Tìm kiếm
          </button>
          {keyword && (
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setKeyword('')
                loadCustomers('')
              }}
            >
              Xóa lọc
            </button>
          )}
        </form>

        {loading ? (
          <p>Đang tải danh sách khách hàng...</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Mã KH</th>
                  <th>Tên khách hàng / Shop</th>
                  <th>Liên hệ</th>
                  <th>Tổng đơn</th>
                  <th>Tổng cước</th>
                  <th>Tổng COD</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center' }}>
                      Chưa có khách hàng phù hợp.
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong className="tracking-code">
                          {c.customerCode}
                        </strong>
                      </td>
                      <td>
                        <strong>{c.fullName}</strong>
                        {c.companyName && (
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            Shop: {c.companyName}
                          </div>
                        )}
                      </td>
                      <td>
                        <div>{c.email}</div>
                        <small>{c.phone || 'Chưa cập nhật SĐT'}</small>
                      </td>
                      <td>{c.orderCount}</td>
                      <td>
                        {Number(c.totalShippingFee).toLocaleString('vi-VN')} ₫
                      </td>
                      <td>{Number(c.totalCod).toLocaleString('vi-VN')} ₫</td>
                      <td>
                        <span
                          className={`user-state ${c.isActive ? 'is-active' : 'is-locked'}`}
                        >
                          {c.isActive ? 'Hoạt động' : 'Tạm khóa'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  )
}
