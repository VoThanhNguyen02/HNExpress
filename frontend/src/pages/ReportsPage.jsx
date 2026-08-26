import MetricCard from '../components/Common/MetricCard.jsx'
import PageHeader from '../shared/layouts/featurePage/PageHeader.jsx';

const bars = [62, 74, 69, 86, 78, 92, 88]

function ReportsPage() {
  return (
    <section className="reports-page">
      <PageHeader 
        title="Báo cáo vận hành" 
        description="Phân tích sản lượng, doanh thu và chất lượng giao nhận" actionLabel="Tải báo cáo" 
      />
      <div className="metrics-grid">
        <MetricCard 
          icon="▤" 
          label="Tổng đơn tháng" 
          value="42.680" 
          note="+12,8%" 
          tone="blue" 
        />
        <MetricCard 
          icon="✓" 
          label="Giao thành công" 
          value="39.512" 
          note="92,6%" 
          tone="green" 
        />
        <MetricCard 
          icon="₫" 
          label="Doanh thu cước" 
          value="1,28 tỷ" 
          note="+18,4%" 
          tone="purple" 
        />
        <MetricCard 
          icon="◷" 
          label="Thời gian giao TB" 
          value="1,8 ngày" 
          note="-0,2 ngày"
          tone="orange" 
        />
      </div>
      
      <div className="reports-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h3>Sản lượng 7 ngày gần nhất</h3>
              <p>Số đơn tạo mới theo ngày</p>
            </div>
          </div>
          <div className="bar-chart">
            {bars.map((value, index) => 
            <div key={index}>
              <span style={{ height: `${value}%` }} />
              <small>{6 + index}/08</small>
              </div>
            )}
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h3>Chất lượng giao hàng</h3>
              <p>Tỷ lệ theo kết quả giao</p>
            </div>
          </div>
          <div className="quality-ring">
            <div>
              <strong>92,6%</strong>
              <span>Thành công</span>
            </div>
          </div>
          <div className="quality-legend">
            <span>
              <i className="green-dot" />
              Giao thành công 
              <strong>39.512</strong>
            </span>
            <span>
              <i className="red-dot" />
              Thất bại / Hoàn 
              <strong>3.168</strong>
            </span>
          </div>
        </article>
        <article className="panel report-wide">
          <div className="panel-heading">
            <div>
              <h3>Hiệu suất theo khu vực</h3>
              <p>Top khu vực có sản lượng cao nhất</p>
            </div>
          </div>
          <div className="region-list">
            {[
              ['TP. Hồ Chí Minh', 12840, 96], 
              ['Hà Nội', 10625, 89], 
              ['Đà Nẵng', 6240, 72], 
              ['Cần Thơ', 4935, 61], 
              ['Hải Phòng', 4040, 52]
              ].map(([name, orders, percent]) => 
                <div key={name}>
                  <strong>{name}</strong>
                  <div>
                    <i style={{ width: `${percent}%` }} />
                  </div>
                  <span>{orders.toLocaleString('vi-VN')} đơn</span>
                </div>
            )}
          </div>
        </article>
      </div>
    </section>
  )
}

export default ReportsPage
