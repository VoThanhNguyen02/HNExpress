import { useEffect, useState } from 'react'
import MetricCard from '../components/Common/MetricCard.jsx'
import { apiRequest } from '../services/apiClient.js'

const serviceLabels = {
  STANDARD: 'Tiêu chuẩn (STANDARD)',
  EXPRESS: 'Nhanh (EXPRESS)',
  SAME_DAY: 'Hỏa tốc (SAME_DAY)',
}

function ReportsPage() {
  const [summary, setSummary] = useState(null)
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      apiRequest('/api/dashboard/summary'),
      apiRequest('/api/orders?page=1&pageSize=100'),
    ])
      .then(([sumRes, orderRes]) => {
        if (!active) return
        setSummary(sumRes)
        setOrders(orderRes)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  function handleExportCsv() {
    if (!summary) return
    const rows = [
      ['Chỉ số', 'Giá trị'],
      ['Tổng đơn hàng', summary.totalOrders],
      ['Đơn hôm nay', summary.todayOrders],
      ['Mới tạo', summary.created],
      ['Chờ lấy / Đã lấy', summary.waitingPickup],
      ['Trong kho', summary.inWarehouse],
      ['Đang trung chuyển', summary.inTransit],
      ['Đang giao', summary.outForDelivery],
      ['Giao thành công', summary.delivered],
      ['Thất bại / Hoàn', summary.failedOrReturned],
      ['Đã hủy', summary.cancelled],
      ['Tổng doanh thu cước (VND)', summary.totalShippingFee],
      ['Tổng tiền COD (VND)', summary.totalCod],
      [],
      ['Ngày', 'Số đơn phát sinh'],
      ...summary.chart.map((c) => [c.label, c.count]),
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
    link.download = `bao-cao-hnexpress-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <section className="reports-page">
        <article className="panel">
          <p>Đang tải báo cáo vận hành...</p>
        </article>
      </section>
    )
  }

  if (error || !summary) {
    return (
      <section className="reports-page">
        <p className="login-error" role="alert">
          {error || 'Không tải được dữ liệu báo cáo.'}
        </p>
      </section>
    )
  }

  const last7 = summary.chart.slice(-7)
  const maxBar = Math.max(...last7.map((d) => d.count), 1)
  const finished = summary.delivered + summary.failedOrReturned
  const successRate =
    finished > 0 ? Math.round((summary.delivered * 1000) / finished) / 10 : 0
  const ringBg =
    finished === 0
      ? '#e2e8f0'
      : `conic-gradient(#16a34a 0 ${successRate}%, #ef4444 ${successRate}% 100%)`

  const serviceCounts = ['SAME_DAY', 'EXPRESS', 'STANDARD'].map((code) => {
    const count = orders.filter((o) => o.serviceType === code).length
    const percent =
      orders.length > 0 ? Math.round((count * 100) / orders.length) : 0
    return { code, label: serviceLabels[code], count, percent }
  })

  return (
    <section className="reports-page">
      <div className="page-heading">
        <div>
          <h2>Báo cáo vận hành</h2>
          <p>
            Phân tích sản lượng, doanh thu cước và chất lượng giao nhận từ dữ
            liệu thật
          </p>
        </div>
        <button
          className="primary-button"
          type="button"
          onClick={handleExportCsv}
        >
          ↓ Tải báo cáo CSV
        </button>
      </div>

      <div className="metrics-grid">
        <MetricCard
          icon="▤"
          label="Tổng đơn hàng"
          value={summary.totalOrders.toLocaleString('vi-VN')}
          note={`${summary.todayOrders} đơn hôm nay`}
          tone="blue"
        />
        <MetricCard
          icon="✓"
          label="Giao thành công"
          value={summary.delivered.toLocaleString('vi-VN')}
          note={
            finished > 0
              ? `${successRate}% kết quả giao`
              : 'Chưa có đơn kết thúc'
          }
          tone="green"
        />
        <MetricCard
          icon="₫"
          label="Doanh thu cước"
          value={`${Number(summary.totalShippingFee).toLocaleString('vi-VN')} ₫`}
          note="Tổng phí vận chuyển"
          tone="purple"
        />
        <MetricCard
          icon="◷"
          label="Tổng tiền COD"
          value={`${Number(summary.totalCod).toLocaleString('vi-VN')} ₫`}
          note="Thu hộ trên toàn bộ đơn"
          tone="orange"
        />
      </div>

      <div className="reports-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h3>Sản lượng 7 ngày gần nhất</h3>
              <p>Số đơn tạo mới theo ngày (giờ VN)</p>
            </div>
          </div>
          <div className="bar-chart">
            {last7.map((item) => (
              <div key={item.date} title={`${item.label}: ${item.count} đơn`}>
                <span
                  style={{
                    height: `${item.count > 0 ? Math.max((item.count / maxBar) * 100, 10) : 3}%`,
                  }}
                />
                <small>{item.label}</small>
              </div>
            ))}
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h3>Chất lượng giao hàng</h3>
              <p>Tỷ lệ thành công / thất bại thực tế</p>
            </div>
          </div>
          <div className="quality-ring" style={{ background: ringBg }}>
            <div>
              <strong>{successRate}%</strong>
              <span>Thành công</span>
            </div>
          </div>
          <div className="quality-legend">
            <span>
              <i className="green-dot" />
              Giao thành công <strong>{summary.delivered}</strong>
            </span>
            <span>
              <i className="red-dot" />
              Thất bại / Hoàn <strong>{summary.failedOrReturned}</strong>
            </span>
          </div>
        </article>

        <article className="panel report-wide">
          <div className="panel-heading">
            <div>
              <h3>Phân bổ theo loại dịch vụ</h3>
              <p>
                Tỷ lệ đơn theo gói vận chuyển ({orders.length} đơn gần nhất)
              </p>
            </div>
          </div>
          <div className="region-list">
            {serviceCounts.map((item) => (
              <div key={item.code}>
                <strong>{item.label}</strong>
                <div>
                  <i style={{ width: `${item.percent}%` }} />
                </div>
                <span>
                  {item.count} đơn ({item.percent}%)
                </span>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}

export default ReportsPage
