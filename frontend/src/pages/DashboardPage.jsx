import StatCard from '../components/StatCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import PrimaryButton from '../components/ui/Button/PrimaryButton.jsx';
import { chartData, recentShipments, stats, statusDistribution, topShippers } from '../data/dashboardMockData.js'

function OrdersChart() {
  const points = chartData.map((value, index) => `${index * (660 / (chartData.length - 1))},${170 - value}`).join(' ')
  return (
    <div className="chart-wrap">
      <svg viewBox="0 0 660 190" role="img" aria-label="Biểu đồ đơn hàng theo ngày">
        {[30, 70, 110, 150].map(y => <line key={y} x1="0" y1={y} x2="660" y2={y} className="grid-line" />)}
        <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2563eb" stopOpacity=".25"/><stop offset="1" stopColor="#2563eb" stopOpacity="0"/></linearGradient></defs>
        <polygon points={`0,190 ${points} 660,190`} fill="url(#area)" />
        <polyline points={points} fill="none" stroke="#2563eb" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {chartData.map((value, index) => <circle key={index} cx={index * (660 / (chartData.length - 1))} cy={170 - value} r="4" fill="white" stroke="#2563eb" strokeWidth="3" />)}
      </svg>
      <div className="chart-labels"><span>01/08</span><span>04/08</span><span>07/08</span><span>10/08</span><span>Hôm nay</span></div>
    </div>
  )
}

function DistributionChart() {
  return (
    <div className="distribution">
      <div className="donut"><div><strong>12.530</strong><span>Tổng đơn</span></div></div>
      <div className="legend">{statusDistribution.map(item => <div key={item.label}><i style={{ background: item.color }} /><span>{item.label}</span><strong>{item.value}%</strong></div>)}</div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <>
      <section className="welcome-row">
        <div><h2>Chào buổi chiều, Nguyễn Văn A 👋</h2><p>Đây là tình hình vận hành của HN Express hôm nay.</p></div>
        <PrimaryButton>+ Tạo đơn hàng</PrimaryButton>
      </section>

      <section className="stats-grid">{stats.map(item => <StatCard key={item.label} item={item} />)}</section>

      <section className="dashboard-grid">
        <article className="panel panel--wide">
          <div className="panel-heading"><div><h3>Sản lượng đơn hàng</h3><p>Số đơn phát sinh trong 12 ngày gần nhất</p></div><span className="panel-chip">+18,2% tháng này</span></div>
          <OrdersChart />
        </article>
        <article className="panel">
          <div className="panel-heading"><div><h3>Phân bổ trạng thái</h3><p>Tỷ lệ theo trạng thái đơn</p></div><button className="more-button">•••</button></div>
          <DistributionChart />
        </article>

        <article className="panel panel--table">
          <div className="panel-heading"><div><h3>Đơn hàng gần đây</h3><p>Cập nhật theo thời gian thực</p></div><button className="text-button">Xem tất cả →</button></div>
          <div className="table-scroll"><table><thead><tr><th>Mã vận đơn</th><th>Khách hàng</th><th>Điểm đến</th><th>COD</th><th>Trạng thái</th></tr></thead><tbody>
            {recentShipments.map(item => <tr key={item.code}><td><strong className="tracking-code">{item.code}</strong></td><td>{item.customer}</td><td>{item.destination}</td><td>{item.cod.toLocaleString('vi-VN')} ₫</td><td><StatusBadge status={item.status} /></td></tr>)}
          </tbody></table></div>
        </article>

        <article className="panel">
          <div className="panel-heading"><div><h3>Top shipper hôm nay</h3><p>Xếp hạng theo đơn thành công</p></div></div>
          <div className="shipper-list">{topShippers.map(([name, count], index) => <div key={name}><span className={`rank rank-${index + 1}`}>{index + 1}</span><span className="shipper-avatar">{name.split(' ').slice(-2).map(x => x[0]).join('')}</span><strong>{name}</strong><span>{count} đơn</span></div>)}</div>
        </article>
      </section>
    </>
  )
}

