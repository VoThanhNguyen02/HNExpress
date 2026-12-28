import { useEffect, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'
import useAutoRefresh from '../hooks/useAutoRefresh.js'

function formatMoney(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} ₫`
}

function formatUtc(value) {
  if (!value) return '-'
  return new Date(value.endsWith('Z') ? value : `${value}Z`).toLocaleString('vi-VN')
}

export default function CodPage() {
  const [summary, setSummary] = useState({
    totalCollected: 0,
    shipperHolding: 0,
    awaitingCustomerPayout: 0,
    paidToCustomers: 0,
  })
  const [shipperPending, setShipperPending] = useState([])
  const [customerPending, setCustomerPending] = useState([])
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadAll({ silent = false } = {}) {
    if (!silent) setError('')
    try {
      const [sum, sp, cp, rec] = await Promise.all([
        apiRequest('/api/cod/summary'),
        apiRequest('/api/cod/shipper-pending'),
        apiRequest('/api/cod/customer-pending'),
        apiRequest('/api/cod/reconciliations'),
      ])
      setSummary(sum)
      setShipperPending(sp)
      setCustomerPending(cp)
      setBatches(rec)
    } catch (err) {
      if (!silent) setError(err.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  useAutoRefresh(() => loadAll({ silent: true }), {
    topics: ['cod', 'orders'],
    fallbackMs: 30000,
    enabled: !busy,
  })

  async function reconcileShipper(shipperId) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await apiRequest('/api/cod/reconciliations/shipper-to-company', {
        method: 'POST',
        body: JSON.stringify({ shipperId }),
      })
      setNotice(result.message)
      await loadAll()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function reconcileCustomer(customerId) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await apiRequest('/api/cod/reconciliations/company-to-customer', {
        method: 'POST',
        body: JSON.stringify({ customerId }),
      })
      setNotice(result.message)
      await loadAll()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>COD &amp; Đối soát</h2>
          <p>Quy trình 2 bước: Shipper nộp tiền về bưu cục → Công ty đối soát trả shop</p>
        </div>
        <button className="secondary-button" type="button" onClick={loadAll} disabled={loading}>
          ↻ Làm mới
        </button>
      </div>

      {error && <p role="alert">{error}</p>}
      {notice && <p role="status" style={{ color: '#15803d', fontWeight: 600 }}>{notice}</p>}

      <div className="order-tabs">
        <div className="order-tab order-tab--active">
          <span>Tổng COD đã thu</span>
          <strong>{formatMoney(summary.totalCollected)}</strong>
        </div>
        <div className="order-tab">
          <span>Shipper đang giữ</span>
          <strong>{formatMoney(summary.shipperHolding)}</strong>
        </div>
        <div className="order-tab">
          <span>Chờ trả shop</span>
          <strong>{formatMoney(summary.awaitingCustomerPayout)}</strong>
        </div>
        <div className="order-tab">
          <span>Đã trả shop</span>
          <strong>{formatMoney(summary.paidToCustomers)}</strong>
        </div>
      </div>

      <div className="order-detail-grid">
        <article className="panel">
          <h3>Bước 1: Shipper nộp COD về bưu cục</h3>
          {shipperPending.length === 0 ? (
            <p style={{ color: '#64748b' }}>Không có shipper nào đang giữ tiền COD chờ nộp.</p>
          ) : (
            <div className="orders-table-wrap">
              <table className="orders-table">
                <thead>
                  <tr>
                    <th>Shipper</th>
                    <th>Số đơn</th>
                    <th>Số tiền</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {shipperPending.map((row) => (
                    <tr key={row.shipperId}>
                      <td>
                        <strong className="tracking-code">{row.shipperCode}</strong>
                        <div className="shop-order-code">{row.fullName}</div>
                      </td>
                      <td>{row.orderCount}</td>
                      <td><strong>{formatMoney(row.totalAmount)}</strong></td>
                      <td>
                        <button
                          type="button"
                          className="primary-button"
                          disabled={busy}
                          onClick={() => reconcileShipper(row.shipperId)}
                        >
                          Xác nhận thu
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="panel">
          <h3>Bước 2: Đối soát trả COD cho shop</h3>
          {customerPending.length === 0 ? (
            <p style={{ color: '#64748b' }}>Chưa có khoản COD nào chờ thanh toán cho shop.</p>
          ) : (
            <div className="orders-table-wrap">
              <table className="orders-table">
                <thead>
                  <tr>
                    <th>Khách hàng</th>
                    <th>Số đơn</th>
                    <th>Số tiền</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {customerPending.map((row) => (
                    <tr key={row.customerId}>
                      <td>
                        <strong className="tracking-code">{row.customerCode}</strong>
                        <div className="shop-order-code">{row.fullName}</div>
                      </td>
                      <td>{row.orderCount}</td>
                      <td><strong>{formatMoney(row.totalAmount)}</strong></td>
                      <td>
                        <button
                          type="button"
                          className="primary-button"
                          disabled={busy}
                          onClick={() => reconcileCustomer(row.customerId)}
                        >
                          Đối soát trả shop
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </div>

      <article className="orders-panel">
        <h3 style={{ padding: '14px 16px 0', margin: 0 }}>Lịch sử bảng kê đối soát</h3>
        <div className="orders-table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Mã bảng kê</th>
                <th>Loại đối soát</th>
                <th>Số đơn</th>
                <th>Tổng tiền</th>
                <th>Người lập</th>
                <th>Trạng thái</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id}>
                  <td><strong className="tracking-code">{b.reconciliationCode}</strong></td>
                  <td>
                    {b.reconciliationType === 'SHIPPER_TO_COMPANY'
                      ? 'Shipper → Công ty'
                      : 'Công ty → Khách hàng'}
                  </td>
                  <td>{b.totalOrders}</td>
                  <td><strong>{formatMoney(b.totalAmount)}</strong></td>
                  <td>{b.createdByName}</td>
                  <td>
                    <span className="status-badge status-DELIVERED">{b.status}</span>
                  </td>
                  <td>{formatUtc(b.confirmedAtUtc || b.createdAtUtc)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && batches.length === 0 && (
            <div className="empty-orders">
              <h3>Chưa có bảng kê đối soát nào</h3>
              <p>Khi shipper giao thành công đơn có COD, tiền sẽ tự hiện ở Bước 1 phía trên.</p>
            </div>
          )}
        </div>
      </article>
    </section>
  )
}
