import { useCallback, useEffect, useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import { apiRequest } from '../services/apiClient.js'
import { getProvinces } from '../services/LocationService.js'
import useAutoRefresh from '../hooks/useAutoRefresh.js'
import { onRealtimeStateChange } from '../services/realtimeClient.js'
import { useI18n } from '../i18n/I18nContext.jsx'

const PERIOD_OPTIONS = [
  { days: 1, vi: 'Hôm nay', en: 'Today' },
  { days: 7, vi: '7 ngày qua', en: 'Last 7 days' },
  { days: 30, vi: '30 ngày qua', en: 'Last 30 days' },
]

function formatVnd(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} ₫`
}

function formatShortMoney(value) {
  const num = Number(value || 0)
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace('.0', '')}tr`
  if (num >= 1_000) return `${Math.round(num / 1_000)}k`
  return String(Math.round(num))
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

function LiveClock() {
  const [now, setNow] = useState(() => new Date())
  const [rtState, setRtState] = useState('offline')
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    const unsub = onRealtimeStateChange(setRtState)
    return () => {
      clearInterval(timer)
      unsub()
    }
  }, [])
  return (
    <span className="dash-live" title={rtState === 'connected' ? 'Đang kết nối SignalR thời gian thực' : 'Đang tự đồng bộ dự phòng'}>
      <i
        className="dash-live-dot"
        style={{ background: rtState === 'connected' ? '#16a34a' : '#f59e0b' }}
      />
      {rtState === 'connected' ? 'Live' : 'Sync'}: {now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })},{' '}
      {now.toLocaleDateString('vi-VN')}
    </span>
  )
}

function formatFullDate(isoDate) {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-')
  return `${d}-${m}-${y}`
}

function TrendChart({ data, mode, isEn }) {
  const [hoverIndex, setHoverIndex] = useState(null)
  const isCod = mode === 'cod'
  const series = [
    { key: isCod ? 'createdCod' : 'createdCount', label: isEn ? 'Created' : 'Phát sinh', color: '#f59e0b' },
    { key: isCod ? 'deliveredCod' : 'deliveredCount', label: isEn ? 'Delivered' : 'Thành công', color: '#38bdf8' },
    { key: isCod ? 'pickedCod' : 'pickedCount', label: isEn ? 'Picked up' : 'Đã lấy', color: '#10b981' },
  ]

  const allVals = data.flatMap((d) => series.map((s) => Number(d[s.key] || 0)))
  const rawMax = Math.max(...allVals, 1)
  const maxVal = isCod ? Math.ceil(rawMax / 10000) * 10000 : Math.max(5, Math.ceil(rawMax))

  const width = 680
  const height = 228
  const padL = 50
  const padR = 20
  const padT = 16
  const padB = 36
  const plotW = width - padL - padR
  const plotH = height - padT - padB

  const getX = (i) =>
    data.length <= 1 ? padL + plotW / 2 : padL + (i * plotW) / (data.length - 1)
  const getY = (val) => padT + plotH - (Number(val || 0) / maxVal) * plotH

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    val: maxVal * ratio,
    y: padT + plotH - ratio * plotH,
  }))

  const labelStep = data.length > 10 ? Math.ceil(data.length / 7) : 1
  const slotW = data.length <= 1 ? plotW : plotW / (data.length - 1)
  const hovered = hoverIndex !== null ? data[hoverIndex] : null
  const hoveredLeftPct =
    hoverIndex !== null ? (getX(hoverIndex) / width) * 100 : 0
  const flipLeft = hoverIndex !== null && hoverIndex > data.length * 0.6

  function handlePointerMove(event) {
    if (!data.length) return
    const rect = event.currentTarget.getBoundingClientRect()
    const relX = ((event.clientX - rect.left) / rect.width) * width
    if (data.length === 1) {
      setHoverIndex(0)
      return
    }
    const rawIdx = Math.round(((relX - padL) / plotW) * (data.length - 1))
    setHoverIndex(Math.max(0, Math.min(data.length - 1, rawIdx)))
  }

  return (
    <div className="trend-chart-wrap">
      <div className="trend-legend">
        {series.map((s) => (
          <span key={s.key}>
            <i style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>

      <div
        className="trend-stage"
        onMouseMove={handlePointerMove}
        onMouseLeave={() => setHoverIndex(null)}
        onTouchStart={(e) => {
          if (e.touches[0]) handlePointerMove({ clientX: e.touches[0].clientX, currentTarget: e.currentTarget })
        }}
        onTouchMove={(e) => {
          if (e.touches[0]) handlePointerMove({ clientX: e.touches[0].clientX, currentTarget: e.currentTarget })
        }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="trend-svg"
          role="img"
          aria-label="Biểu đồ xu hướng Hàng - Tiền"
        >
          {hovered && (
            <rect
              x={Math.max(padL, getX(hoverIndex) - slotW / 2)}
              y={padT}
              width={
                Math.min(width - padR, getX(hoverIndex) + slotW / 2) -
                Math.max(padL, getX(hoverIndex) - slotW / 2)
              }
              height={plotH}
              fill="rgba(15, 23, 42, 0.065)"
              rx="4"
            />
          )}

          {yTicks.map((t) => (
            <g key={t.val}>
              <line
                x1={padL}
                y1={t.y}
                x2={width - padR}
                y2={t.y}
                stroke="#e6ebf3"
                strokeDasharray={t.val === 0 ? undefined : '4 4'}
              />
              <text
                x={padL - 8}
                y={t.y + 4}
                textAnchor="end"
                fill="#94a3b8"
                fontSize="11"
              >
                {isCod ? formatShortMoney(t.val) : `${Math.round(t.val)} ĐH`}
              </text>
            </g>
          ))}

          {series.map((s) => {
            const pts = data.map((d, i) => `${getX(i)},${getY(d[s.key])}`).join(' ')
            return (
              <g key={s.key}>
                {data.length > 1 && (
                  <polyline
                    points={pts}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {data.map((d, i) => {
                  const isActive = i === hoverIndex
                  return (
                    <circle
                      key={`${s.key}-${d.date}`}
                      cx={getX(i)}
                      cy={getY(d[s.key])}
                      r={isActive ? 6 : data.length > 16 ? 2.5 : 3.5}
                      fill={isActive ? s.color : '#fff'}
                      stroke={isActive ? '#fff' : s.color}
                      strokeWidth={isActive ? 2.5 : 2}
                    />
                  )
                })}
              </g>
            )
          })}

          {data.map((d, i) => {
            const show = i % labelStep === 0 || i === data.length - 1 || i === hoverIndex
            if (!show) return null
            return (
              <text
                key={`x-${d.date}`}
                x={getX(i)}
                y={height - 10}
                textAnchor="middle"
                fill={i === hoverIndex ? '#1d4ed8' : '#64748b'}
                fontWeight={i === hoverIndex ? '700' : '400'}
                fontSize="11"
              >
                {d.label}
              </text>
            )
          })}
        </svg>

        {hovered && (
          <div
            className={`trend-tooltip ${flipLeft ? 'is-left' : ''}`}
            style={{ left: `${hoveredLeftPct}%` }}
          >
            <div className="trend-tooltip-date">{formatFullDate(hovered.date)}</div>
            <div className="trend-tooltip-body">
              {series.map((s) => (
                <div key={s.key} className="trend-tooltip-row">
                  <i style={{ background: s.color }} />
                  <span>{s.label}:</span>
                  <strong>
                    {isCod ? formatVnd(hovered[s.key]) : `${hovered[s.key]} ĐH`}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        )}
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
  onNavigate,
}) {
  const { lang } = useI18n()
  const isEn = lang === 'en'
  const [days, setDays] = useState(7)
  const [chartMode, setChartMode] = useState('orders')
  const [issueTab, setIssueTab] = useState('issues')
  const [data, setData] = useState(null)
  const [provinceMap, setProvinceMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getProvinces()
      .then((list) => {
        if (!active || !Array.isArray(list)) return
        const map = {}
        list.forEach((p) => {
          map[String(p.code)] = p.name
        })
        setProvinceMap(map)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const loadSummary = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true)
      try {
        const res = await apiRequest(`/api/dashboard/summary?days=${days}`)
        setData(res)
        setError('')
      } catch (err) {
        if (!silent) setError(err.message)
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [days],
  )

  useEffect(() => {
    loadSummary()
  }, [loadSummary])

  useAutoRefresh(() => loadSummary({ silent: true }), {
    topics: ['orders', 'shippers', 'cod'],
    fallbackMs: 30000,
    enabled: true,
  })

  const isStaff = (user?.roles || []).some((r) =>
    ['ADMIN', 'DISPATCHER', 'WAREHOUSE_STAFF'].includes(r),
  )

  const kpis = data?.kpis

  return (
    <section className="dash-page">
      <div className="dash-topbar">
        <div className="dash-topbar-left">
          <LiveClock />
          <span className="dash-greeting">
            {isEn ? 'Hello,' : 'Xin chào,'} <strong>{user?.name || (isEn ? 'there' : 'Bạn')}</strong>
          </span>
        </div>
        <div className="dash-periods">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.days}
              type="button"
              className={days === opt.days ? 'is-active' : ''}
              onClick={() => setDays(opt.days)}
            >
              {isEn ? opt.en : opt.vi}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}

      {!data && loading ? (
        <article className="panel">
          <p>Đang tải dữ liệu Xu hướng Hàng - Tiền...</p>
        </article>
      ) : data ? (
        <>
          <div className="kpi-trend-grid">
            <div className="kpi-2x2">
              <article className="kpi-tile is-amber">
                <div className="kpi-tile-icon">↗</div>
                <h4>{isEn ? 'CREATED' : 'PHÁT SINH'}</h4>
                <div className="kpi-tile-row">
                  <strong>{(kpis?.created?.count ?? 0).toLocaleString('vi-VN')}</strong>
                  <span>{isEn ? 'ORD' : 'ĐH'}</span>
                </div>
                <div className="kpi-tile-row is-sub">
                  <strong>{formatVnd(kpis?.created?.cod)}</strong>
                  <span>COD</span>
                </div>
              </article>

              <article className="kpi-tile is-teal">
                <div className="kpi-tile-icon">📦</div>
                <h4>{isEn ? 'PICKED UP' : 'ĐÃ LẤY'}</h4>
                <div className="kpi-tile-row">
                  <strong>{(kpis?.pickedUp?.count ?? 0).toLocaleString('vi-VN')}</strong>
                  <span>{isEn ? 'ORD' : 'ĐH'}</span>
                </div>
                <div className="kpi-tile-row is-sub">
                  <strong>{formatVnd(kpis?.pickedUp?.cod)}</strong>
                  <span>COD</span>
                </div>
              </article>

              <article className="kpi-tile is-blue">
                <div className="kpi-tile-icon">✓</div>
                <h4>{isEn ? 'DELIVERED' : 'THÀNH CÔNG'}</h4>
                <div className="kpi-tile-row">
                  <strong>{(kpis?.delivered?.count ?? 0).toLocaleString('vi-VN')}</strong>
                  <span>{isEn ? 'ORD' : 'ĐH'}</span>
                </div>
                <div className="kpi-tile-row is-sub">
                  <strong>{formatVnd(kpis?.delivered?.cod)}</strong>
                  <span>COD</span>
                </div>
              </article>

              <article className="kpi-tile is-green">
                <div className="kpi-tile-icon">₫</div>
                <h4>{isEn ? 'SHIPPING FEE' : 'PHÍ VẬN CHUYỂN'}</h4>
                <div className="kpi-tile-row">
                  <strong>{formatVnd(kpis?.shippingFee?.deliveryFee)}</strong>
                  <span>{isEn ? 'DELIV' : 'GIAO'}</span>
                </div>
                <div className="kpi-tile-row is-sub">
                  <strong>{formatVnd(kpis?.shippingFee?.returnFee)}</strong>
                  <span>{isEn ? 'RETURN' : 'HOÀN'}</span>
                </div>
              </article>
            </div>

            <article className="panel trend-panel">
              <div className="panel-heading">
                <div>
                  <h3>{isEn ? 'Order & Cash Trend' : 'Xu hướng Hàng - Tiền'}</h3>
                  <p>
                    {isEn
                      ? `Activity in the last ${days} day(s) (VN time)`
                      : `Biến động trong ${days === 1 ? 'hôm nay' : `${days} ngày gần nhất`} (theo giờ VN)`}
                  </p>
                </div>
                <div className="trend-switch">
                  <button
                    type="button"
                    className={chartMode === 'orders' ? 'is-active' : ''}
                    onClick={() => setChartMode('orders')}
                  >
                    {isEn ? 'Orders' : 'Đơn hàng'}
                  </button>
                  <button
                    type="button"
                    className={chartMode === 'cod' ? 'is-active' : ''}
                    onClick={() => setChartMode('cod')}
                  >
                    {isEn ? 'COD Value' : 'Tiền COD'}
                  </button>
                </div>
              </div>
              <TrendChart data={data.trend || []} mode={chartMode} isEn={isEn} />
            </article>
          </div>

          <section className="dashboard-grid">
            <article className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Phân bổ trạng thái</h3>
                  <p>
                    Tỷ lệ đơn trong {days === 1 ? 'hôm nay' : `${days} ngày gần nhất`}
                  </p>
                </div>
              </div>
              <DistributionChart
                items={data.statusDistribution}
                total={data.periodTotalOrders ?? data.totalOrders}
              />
            </article>

            <article className="panel panel--wide">
              <div className="panel-heading">
                <div>
                  <h3>Trạng thái khác &amp; Cảnh báo</h3>
                  <p>
                    Đơn đang gặp sự cố hiện tại ({data.totalIssueOrders ?? 0} ĐH) &amp; cảnh báo SLA
                  </p>
                </div>
                <div className="trend-switch">
                  <button
                    type="button"
                    className={issueTab === 'issues' ? 'is-active' : ''}
                    onClick={() => setIssueTab('issues')}
                  >
                    Đơn kiện vấn đề
                  </button>
                  <button
                    type="button"
                    className={issueTab === 'sla' ? 'is-active' : ''}
                    onClick={() => setIssueTab('sla')}
                  >
                    Cảnh báo SLA
                  </button>
                </div>
              </div>

              {issueTab === 'issues' ? (
                <div className="issue-list">
                  {(data.issues || []).map((item) => (
                    <div key={item.key} className="issue-row">
                      <div className="issue-label">
                        <span className="issue-ico" style={{ color: item.color }}>
                          {item.icon}
                        </span>
                        <strong>{item.label}</strong>
                      </div>
                      <strong className="issue-count" style={{ color: item.color }}>
                        {item.count} ĐH
                      </strong>
                      <div className="issue-ring-wrap">
                        <span
                          className="issue-ring"
                          style={{
                            background: `conic-gradient(${item.color} ${item.percent}%, #e2e8f0 ${item.percent}% 100%)`,
                          }}
                        />
                        <span>{item.percent}%</span>
                      </div>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => onViewOrders?.(item.targetTab || 'all')}
                      >
                        Xem đơn ›
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="sla-list">
                  {(data.slaAlerts || []).map((alert) => (
                    <div key={alert.key} className={`sla-row is-${alert.tone}`}>
                      <div className="issue-label">
                        <span className="issue-ico">{alert.icon}</span>
                        <strong>{alert.label}</strong>
                      </div>
                      <span className={`sla-pill is-${alert.tone}`}>
                        {alert.value}
                      </span>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() =>
                          alert.page === 'orders'
                            ? onViewOrders?.(alert.targetTab || 'all')
                            : onNavigate?.(alert.page)
                        }
                      >
                        Xử lý ›
                      </button>
                    </div>
                  ))}
                </div>
              )}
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
                          <td>{formatVnd(item.codAmount)}</td>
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

          <div className="top-duo-grid">
            <article className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Top mặt hàng gửi nhiều</h3>
                  <p>
                    Sản lượng trong {days === 1 ? 'hôm nay' : `${days} ngày gần nhất`}
                  </p>
                </div>
              </div>
              {(data.topItems || []).length === 0 ? (
                <p style={{ color: '#64748b', fontSize: 13 }}>Chưa có dữ liệu mặt hàng.</p>
              ) : (
                <div className="mini-rank-list">
                  {data.topItems.map((item, idx) => (
                    <div key={item.name} className="mini-rank-row">
                      <span className={`rank rank-${idx + 1}`}>{idx + 1}</span>
                      <strong>{item.name}</strong>
                      <span className="mini-rank-val">
                        {item.orderCount} ĐH · {item.totalQty} sp
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>

            <article className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Top khu vực nhận hàng</h3>
                  <p>
                    Tỉnh/thành có sản lượng cao nhất ({days === 1 ? 'hôm nay' : `${days} ngày gần nhất`})
                  </p>
                </div>
              </div>
              {(data.topRegions || []).length === 0 ? (
                <p style={{ color: '#64748b', fontSize: 13 }}>Chưa có dữ liệu khu vực.</p>
              ) : (
                <div className="mini-rank-list">
                  {data.topRegions.map((reg, idx) => (
                    <div key={reg.region} className="mini-rank-row">
                      <span className={`rank rank-${idx + 1}`}>{idx + 1}</span>
                      <strong>
                        {provinceMap[String(reg.region)] || `Tỉnh/TP #${reg.region}`}
                      </strong>
                      <span className="mini-rank-val">
                        {reg.orderCount} ĐH
                        {reg.returnCount > 0 ? ` · ${reg.returnCount} hoàn` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>
        </>
      ) : null}
    </section>
  )
}
