import { useMemo, useState, useEffect } from 'react'
import { apiRequest } from '../services/apiClient.js'
import StatusBadge from '../components/StatusBadge.jsx'
import useAutoRefresh from '../hooks/useAutoRefresh.js'
import QRCode from 'qrcode'

const orderTabs = [
  { id: 'all', label: 'Tất cả' },
  { id: 'CREATED', label: 'Mới tạo' },
  { id: 'WAITING_PICKUP', label: 'Chờ lấy hàng' },
  { id: 'PICKED_UP', label: 'Đã lấy hàng' },
  { id: 'AT_ORIGIN_WAREHOUSE', label: 'Nhập kho nguồn' },
  { id: 'IN_TRANSIT', label: 'Đang trung chuyển' },
  { id: 'AT_DESTINATION_WAREHOUSE', label: 'Tới kho đích' },
  { id: 'OUT_FOR_DELIVERY', label: 'Đang giao' },
  { id: 'DELIVERED', label: 'Giao thành công' },
  { id: 'DELIVERY_FAILED', label: 'Giao thất bại' },
  { id: 'RETURNING', label: 'Đang hoàn' },
  { id: 'RETURNED', label: 'Đã hoàn' },
  { id: 'CANCELLED', label: 'Đã hủy' },
]

function OrdersPage({ onCreateOrder, onSelectOrder, initialTab = 'all', initialTabKey = 0 }) {
  const [orders, setOrders] = useState([])
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState(initialTab || 'all')
  const [keyword, setKeyword] = useState('')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const [bulkBusy, setBulkBusy] = useState(false)
  const [actionMsg, setActionMsg] = useState('')

  async function loadOrders({ silent = false } = {}) {
    if (!silent) {
      setLoading(true)
      setLoadError('')
    }
    try {
      const shipments = []
      for (let page = 1; ; page++) {
        const batch = await apiRequest(`/api/orders?page=${page}&pageSize=100`)
        shipments.push(...batch)
        if (batch.length < 100) break
      }

      setOrders(
        shipments.map((item) => {
          const rawIso = item.createdAtUtc.endsWith('Z')
            ? item.createdAtUtc
            : `${item.createdAtUtc}Z`
          const createdDate = new Date(rawIso)
          return {
            id: item.id,
            code: item.trackingNumber,
            senderName: item.senderName || '-',
            senderPhone: item.senderPhone || '',
            senderAddress: item.senderAddress || '-',
            receiver: item.receiverName,
            receiverPhone: item.receiverPhone || '',
            destination: item.receiverAddress || '-',
            shopOrderCode: item.shopOrderCode || '',
            serviceType: item.serviceType || 'STANDARD',
            content: item.itemSummary || '-',
            rawDate: createdDate,
            createdAt: createdDate.toLocaleString('vi-VN'),
            weight: `${Number(item.totalWeight || 0)} kg`,
            fee: Number(item.shippingFee) || 0,
            cod: Number(item.codAmount) || 0,
            status: item.currentStatus,
          }
        }),
      )
    } catch (error) {
      if (!silent) setLoadError(error.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [])

  useAutoRefresh(() => loadOrders({ silent: true }), {
    topics: ['orders'],
    fallbackMs: 30000,
    enabled: !bulkBusy,
  })

  useEffect(() => {
    if (initialTabKey > 0) {
      setActiveTab(initialTab || 'all')
      setSelectedIds([])
    }
  }, [initialTab, initialTabKey])

  const filteredOrders = useMemo(
    () =>
      orders.filter((order) => {
        const matchesTab = activeTab === 'all' || order.status === activeTab
        const query = searchKeyword.trim().toLowerCase()
        const matchesQuery =
          !query ||
          order.code.toLowerCase().includes(query) ||
          order.shopOrderCode.toLowerCase().includes(query) ||
          order.receiver.toLowerCase().includes(query)
        const matchesFrom =
          !fromDate || order.rawDate >= new Date(`${fromDate}T00:00:00`)
        const matchesTo =
          !toDate || order.rawDate <= new Date(`${toDate}T23:59:59`)
        return matchesTab && matchesQuery && matchesFrom && matchesTo
      }),
    [orders, activeTab, searchKeyword, fromDate, toDate],
  )
  const totalCod = filteredOrders.reduce((sum, order) => sum + order.cod, 0)
  const totalFee = filteredOrders.reduce((sum, order) => sum + order.fee, 0)
  const allFilteredSelected =
    filteredOrders.length > 0 &&
    filteredOrders.every((o) => selectedIds.includes(o.id))

  function clearFilters() {
    setKeyword('')
    setSearchKeyword('')
    setFromDate('')
    setToDate('')
    setActiveTab('all')
    setSelectedIds([])
  }

  function toggleSelect(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  function toggleSelectAll() {
    if (allFilteredSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !filteredOrders.some((o) => o.id === id)),
      )
    } else {
      setSelectedIds((prev) => [
        ...new Set([...prev, ...filteredOrders.map((o) => o.id)]),
      ])
    }
  }

  async function handleBulkCancel() {
    const targets = orders.filter(
      (o) =>
        selectedIds.includes(o.id) &&
        !['DELIVERED', 'RETURNED', 'CANCELLED'].includes(o.status),
    )
    if (targets.length === 0) {
      setActionMsg('Các đơn đã chọn đều đã kết thúc nên không thể hủy.')
      return
    }
    if (!window.confirm(`Xác nhận hủy ${targets.length} đơn hàng đã chọn?`))
      return
    setBulkBusy(true)
    setActionMsg('')
    let ok = 0
    for (const order of targets) {
      try {
        await apiRequest(`/api/orders/${order.id}/status`, {
          method: 'POST',
          body: JSON.stringify({
            newStatus: 'CANCELLED',
            note: 'Hủy hàng loạt từ quản lý đơn hàng',
          }),
        })
        ok++
      } catch {
        // bỏ qua đơn lỗi quyền/trạng thái
      }
    }
    setBulkBusy(false)
    setSelectedIds([])
    setActionMsg(`Đã hủy ${ok}/${targets.length} đơn hàng.`)
    await loadOrders()
  }

  async function handleBulkPrint() {
    const targets = orders.filter((o) => selectedIds.includes(o.id))
    if (targets.length === 0) return
    const win = window.open('', '_blank', 'width=900,height=700')
    if (!win) {
      setActionMsg(
        'Trình duyệt đang chặn popup. Vui lòng cho phép mở cửa sổ in.',
      )
      return
    }
    const escapeHtml = (value) =>
      String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
    const labels = await Promise.all(
      targets.map(async (o) => {
        const trackUrl = `${window.location.origin}/tracking?track=${encodeURIComponent(o.code)}`
        const qr = await QRCode.toDataURL(trackUrl, { width: 160, margin: 1 })
        return `
          <div class="lbl">
            <div class="head"><strong>HN EXPRESS</strong><span>${escapeHtml(o.serviceType)}</span></div>
            <div class="mid">
              <div><small>MÃ VẬN ĐƠN</small><div class="code">${escapeHtml(o.code)}</div><small>${escapeHtml(o.weight)}</small></div>
              <img src="${qr}" width="84" height="84" />
            </div>
            <div class="box"><small>GỬI:</small> <b>${escapeHtml(o.senderName)}</b> (${escapeHtml(o.senderPhone)})<br/>${escapeHtml(o.senderAddress)}</div>
            <div class="box recv"><small>NHẬN:</small> <b>${escapeHtml(o.receiver)}</b> (${escapeHtml(o.receiverPhone)})<br/>${escapeHtml(o.destination)}</div>
            <div class="foot">COD: <b>${o.cod.toLocaleString('vi-VN')} ₫</b> · Cước: ${o.fee.toLocaleString('vi-VN')} ₫</div>
          </div>`
      }),
    )
    win.document.write(`
      <html><head><title>In ${targets.length} tem QR</title>
      <style>
        body{font-family:system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:12px;padding:12px}
        .lbl{width:95mm;border:2px solid #0f172a;padding:10px;page-break-inside:avoid;font-size:12px}
        .head,.mid,.foot{display:flex;justify-content:space-between;align-items:center}
        .head{border-bottom:2px solid #0f172a;padding-bottom:6px;margin-bottom:6px}
        .code{font-family:monospace;font-size:15px;font-weight:800}
        .box{border:1px solid #94a3b8;padding:6px;margin-top:6px}
        .recv{border:2px solid #0f172a}
        .foot{border-top:1px dashed #334155;margin-top:8px;padding-top:6px}
      </style></head><body>${labels.join('')}
      <script>window.onload=()=>window.print()</script></body></html>
    `)
    win.document.close()
  }

  function handleExportCsv() {
    const source =
      selectedIds.length > 0
        ? filteredOrders.filter((o) => selectedIds.includes(o.id))
        : filteredOrders
    const rows = [
      [
        'Mã vận đơn',
        'Mã shop',
        'Người nhận',
        'SĐT nhận',
        'Địa chỉ',
        'Nội dung',
        'Trọng lượng',
        'Cước phí',
        'COD',
        'Trạng thái',
        'Thời gian tạo',
      ],
      ...source.map((o) => [
        o.code,
        o.shopOrderCode,
        o.receiver,
        o.receiverPhone,
        o.destination,
        o.content,
        o.weight,
        o.fee,
        o.cod,
        o.status,
        o.createdAt,
      ]),
    ]
    const csv =
      '\uFEFF' +
      rows
        .map((r) =>
          r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','),
        )
        .join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `don-hang-hnexpress-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>Quản lý đơn hàng</h2>
          <p>Theo dõi và quản lý toàn bộ đơn vận chuyển</p>
        </div>
        <button
          className="primary-button"
          type="button"
          onClick={onCreateOrder}
        >
          + Tạo đơn hàng
        </button>
      </div>

      {loading && <p role="status">Đang tải vận đơn...</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {actionMsg && <p className="login-success">{actionMsg}</p>}
      <div className="order-tabs">
        {orderTabs.map((tab) => (
          <button
            key={tab.id}
            className={`order-tab ${activeTab === tab.id ? 'order-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span>{tab.label}</span>
            <strong>
              {(tab.id === 'all'
                ? orders.length
                : orders.filter((order) => order.status === tab.id).length
              ).toLocaleString('vi-VN')}
            </strong>
          </button>
        ))}
      </div>
      <article className="orders-panel">
        <div className="order-filters">
          <label className="filter-field filter-field--search">
            <span>Mã vận đơn</span>
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Nhập mã vận đơn, mã shop hoặc người nhận"
            />
          </label>
          <label className="filter-field">
            <span>Từ ngày</span>
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />
          </label>
          <label className="filter-field">
            <span>Đến ngày</span>
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
            />
          </label>
          <label className="filter-field">
            <span>Loại giao</span>
            <select defaultValue="all">
              <option value="all">Tất cả</option>
              <option value="partial">Giao một phần</option>
              <option value="normal">Giao toàn bộ</option>
            </select>
          </label>
          <div className="filter-actions">
            <button className="secondary-button" onClick={clearFilters}>
              Xóa lọc
            </button>
            <button
              className="primary-button"
              onClick={() => setSearchKeyword(keyword)}
            >
              Tìm kiếm
            </button>
          </div>
        </div>
        <div className="orders-toolbar">
          <span>
            Đã chọn: <strong>{selectedIds.length}</strong>
          </span>
          <div>
            <button
              type="button"
              disabled={selectedIds.length === 0 || bulkBusy}
              onClick={handleBulkCancel}
            >
              Hủy ({selectedIds.length})
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handleBulkPrint}
            >
              In ({selectedIds.length})
            </button>
            <button
              type="button"
              className="export-button"
              onClick={handleExportCsv}
            >
              ↓ Xuất dữ liệu ({selectedIds.length || filteredOrders.length})
            </button>
          </div>
        </div>
        <div className="orders-table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    aria-label="Chọn tất cả"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th>Mã vận đơn</th>
                <th>Người nhận</th>
                <th>Địa chỉ chi tiết</th>
                <th>Nội dung hàng hóa</th>
                <th>Thời gian tạo đơn</th>
                <th>Trọng lượng</th>
                <th>Cước phí</th>
                <th>COD</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.code}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Chọn ${order.code}`}
                      checked={selectedIds.includes(order.id)}
                      onChange={() => toggleSelect(order.id)}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="tracking-code tracking-link"
                      onClick={() => onSelectOrder(order.id)}
                    >
                      {order.code}
                    </button>
                    {order.shopOrderCode && (
                      <div className="shop-order-code">
                        Shop: {order.shopOrderCode}
                      </div>
                    )}
                  </td>
                  <td>{order.receiver}</td>
                  <td>{order.destination}</td>
                  <td>{order.content}</td>
                  <td>{order.createdAt}</td>
                  <td>{order.weight}</td>
                  <td>{order.fee.toLocaleString('vi-VN')} ₫</td>
                  <td>{order.cod.toLocaleString('vi-VN')} ₫</td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="row-action"
                      title="Xem chi tiết đơn"
                      onClick={() => onSelectOrder(order.id)}
                    >
                      •••
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !loadError && filteredOrders.length === 0 && (
            <div className="empty-orders">
              <div className="empty-box">⌑</div>
              <h3>Tạm thời chưa có dữ liệu</h3>
              <p>Hãy thay đổi bộ lọc hoặc tạo đơn hàng mới.</p>
            </div>
          )}
        </div>
        <div className="orders-summary">
          <span>
            Hiển thị: <strong>{filteredOrders.length} đơn hàng</strong>
          </span>
          <span>
            COD thực thu: <strong>{totalCod.toLocaleString('vi-VN')} ₫</strong>
          </span>
          <span>
            Tổng cước phí: <strong>{totalFee.toLocaleString('vi-VN')} ₫</strong>
          </span>
        </div>
      </article>
    </section>
  )
}

export default OrdersPage
