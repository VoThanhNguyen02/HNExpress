import { useEffect, useState } from 'react'
import StatCard from '../components/StatCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { apiRequest } from '../services/apiClient.js'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Chào buổi sáng'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

function buildDonutGradient(items, total) {
  if (!total) return '#e2e8f0'
  let acc = 0
  const stops = []
  items.forEach((item) => {
    const pct = (item.count * 100) / total
    if (pct <= 0) return
    const start = acc.toFixed(1)
    acc += pct
    stops.push(`${item.color} ${start}% ${acc.toFixed(1)}%`)
  })
  return stops.length > 0 ? `conic-gradient(${stops.join(', ')})` : '#e2e8f0'
}

function OrdersChart({ data }) {
  const maxVal = Math.max(...data.map((d) => d.count), 1)
  const stepX = data.length > 1 ? 660 / (data.length - 1) : 0
  const coords = data.map((d, i) => ({
    x: i * stepX,
    y: 165 - (d.count / maxVal) * 130,
    ...d,
  }))
  const points = coords.map((p) => `${p.x},${p.y}`).join(' ')
  const labelIndices = [0, 3, 6, 9, data.length - 1].filter(
    (i, idx, arr) => i >= 0 && i < data.length && arr.indexOf(i) === idx,
  )

  return (
    <div className="chart-wrap">
      <svg
        viewBox="0 0 660 190"
        role="img"
        aria-label="Biểu đồ đơn hàng theo ngày"
      >
        {[35, 78, 121, 165].map((y) => (
          <line key={y} x1="0" y1={y} x2="660" y2={y} className="grid-line" />
        ))}
        <defs>
          <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2563eb" stopOpacity=".25" />
            <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`0,190 ${points} 660,190`} fill="url(#area)" />
        <polyline
          points={points}
          fill="none"
          stroke="#2563eb"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((p) => (
          <circle
            key={p.date}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="white"
            stroke="#2563eb"
            strokeWidth="3"
          >
            <title>{`${p.label}: ${p.count} đơn`}</title>
          </circle>
        ))}
      </svg>
      <div className="chart-labels">
        {labelIndices.map((idx, pos) => (
          <span key={idx}>
            {pos === labelIndices.length - 1 ? 'Hôm nay' : data[idx].label}
          </span>
        ))}
      </div>
    </div>
  )
}

function DistributionChart({ items, total }) {
  return (
    <div className="distribution">
      <div
        className="donut"
        style={{ background: buildDonutGradient(items, total) }}
      >
        <div>
          <strong>{total.toLocaleString('vi-VN')}</strong>
          <span>Tổng đơn</span>
        </div>
      </div>
      <div className="legend">
        {items.map((item) => (
          <div key={item.label}>
            <i style={{ background: item.color }} />
            <span>{item.label}</span>
            <strong>{item.value}%</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function DashboardPage({
  user,
  onCreateOrder,
  onViewOrders,
  onSelectOrder,
}) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/api/dashboard/summary')
      .then((res) => {
        if (active) setData(res)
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

  const isStaff = (user?.roles || []).some((r) =>
    ['ADMIN', 'DISPATCHER', 'WAREHOUSE_STAFF'].includes(r),
  )

  const todayTrend = !data
    ? 0
    : data.yesterdayOrders === 0
      ? data.todayOrders > 0
        ? 100
        : 0
      : Math.round(
          ((data.todayOrders - data.yesterdayOrders) * 100) /
            data.yesterdayOrders,
        )

  const stats = data
    ? [
        {
          label: 'Tổng đơn hàng',
          value: data.totalOrders,
          trend: todayTrend,
          icon: '▤',
          color: '#2563eb',
          softColor: '#eaf1ff',
        },
        {
          label: 'Chờ lấy / Mới',
          value: data.created + data.waitingPickup,
          trend: 0,
          icon: '◷',
          color: '#f59e0b',
          softColor: '#fff6df',
        },
        {
          label: 'Trong kho',
          value: data.inWarehouse,
          trend: 0,
          icon: '⌂',
          color: '#4f46e5',
          softColor: '#eeedff',
        },
        {
          label: 'Đang trung chuyển',
          value: data.inTransit,
          trend: 0,
          icon: '▰',
          color: '#7c3aed',
          softColor: '#f2eaff',
        },
        {
          label: 'Đang giao',
          value: data.outForDelivery,
          trend: 0,
          icon: '➜',
          color: '#0891b2',
          softColor: '#e6f8fb',
        },
        {
          label: 'Giao thành công',
          value: data.delivered,
          trend: 0,
          icon: '✓',
          color: '#16a34a',
          softColor: '#eaf8ee',
        },
        {
          label: 'Thất bại / Hoàn',
          value: data.failedOrReturned,
          trend: 0,
          icon: '!',
          color: '#dc2626',
          softColor: '#fff0f0',
        },
      ]
    : []

  return (
    <>
      <section className="welcome-row">
        <div>
          <h2>
            {getGreeting()}, {user?.name || 'Bạn'} 👋
          </h2>
          <p>
            {data
              ? `Hôm nay có ${data.todayOrders} đơn mới • Tổng COD ${Number(data.totalCod).toLocaleString('vi-VN')} ₫`
              : 'Đây là tình hình vận hành của HN Express hôm nay.'}
          </p>
        </div>
        <button
          className="primary-button"
          type="button"
          onClick={onCreateOrder}
        >
          + Tạo đơn hàng
        </button>
      </section>

      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}

      {loading || !data ? (
        <article className="panel">
          <p>Đang tải số liệu tổng quan...</p>
        </article>
      ) : (
        <>
          <section className="stats-grid">
            {stats.map((item) => (
              <StatCard key={item.label} item={item} />
            ))}
          </section>

          <section className="dashboard-grid">
            <article className="panel panel--wide">
              <div className="panel-heading">
                <div>
                  <h3>Sản lượng đơn hàng</h3>
                  <p>Số đơn phát sinh trong 12 ngày gần nhất</p>
                </div>
                <span className="panel-chip">
                  Cước: {Number(data.totalShippingFee).toLocaleString('vi-VN')}{' '}
                  ₫
                </span>
              </div>
              <OrdersChart data={data.chart} />
            </article>

            <article className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Phân bổ trạng thái</h3>
                  <p>Tỷ lệ theo dữ liệu thực tế</p>
                </div>
              </div>
              <DistributionChart
                items={data.statusDistribution}
                total={data.totalOrders}
              />
            </article>

            <article className="panel panel--table">
              <div className="panel-heading">
                <div>
                  <h3>Đơn hàng gần đây</h3>
                  <p>Cập nhật trực tiếp từ MySQL</p>
                </div>
                <button
                  className="text-button"
                  type="button"
                  onClick={onViewOrders}
                >
                  Xem tất cả →
                </button>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Mã vận đơn</th>
                      <th>Người nhận</th>
                      <th>Địa chỉ</th>
                      <th>COD</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentOrders.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center' }}>
                          Chưa có đơn hàng nào.
                        </td>
                      </tr>
                    ) : (
                      data.recentOrders.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <button
                              type="button"
                              className="text-button"
                              onClick={() => onSelectOrder?.(item.id)}
                            >
                              <strong className="tracking-code">
                                {item.trackingNumber}
                              </strong>
                            </button>
                          </td>
                          <td>{item.receiverName}</td>
                          <td>{item.receiverAddress}</td>
                          <td>
                            {Number(item.codAmount).toLocaleString('vi-VN')} ₫
                          </td>
                          <td>
                            <StatusBadge status={item.currentStatus} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </article>

            {isStaff && (
              <article className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Top shipper</h3>
                    <p>Xếp hạng theo đơn giao hoàn tất</p>
                  </div>
                </div>
                {data.topShippers.length === 0 ? (
                  <p>Chưa có đơn giao hoàn tất.</p>
                ) : (
                  <div className="shipper-list">
                    {data.topShippers.map((s, index) => (
                      <div key={`${s.fullName}-${index}`}>
                        <span className={`rank rank-${index + 1}`}>
                          {index + 1}
                        </span>
                        <span className="shipper-avatar">
                          {s.fullName
                            .split(' ')
                            .slice(-2)
                            .map((x) => x[0])
                            .join('')
                            .toUpperCase()}
                        </span>
                        <strong>{s.fullName}</strong>
                        <span>{s.completedCount} đơn</span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            )}
          </section>
        </>
      )}
    </>
  )
}
