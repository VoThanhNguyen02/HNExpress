function MetricCard({ icon, label, value, note, tone = 'blue' }) {
  return (
    <article className="metric-card">
      <span className={`metric-icon tone-${tone}`}>{icon}</span>
      <div><small>{label}</small><strong>{value}</strong></div>
      {note && <em>{note}</em>}
    </article>
  )
}

export default MetricCard
