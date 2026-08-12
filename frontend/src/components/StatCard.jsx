export default function StatCard({ item }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className="stat-icon" style={{ background: item.softColor, color: item.color }}>{item.icon}</span>
        <span className={`trend ${item.trend < 0 ? 'trend--down' : ''}`}>{item.trend > 0 ? '↗' : '↘'} {Math.abs(item.trend)}%</span>
      </div>
      <p>{item.label}</p>
      <strong>{item.value.toLocaleString('vi-VN')}</strong>
      <small>so với hôm qua</small>
    </article>
  )
}

