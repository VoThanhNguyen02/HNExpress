function SimpleBadge({ children, tone = 'blue' }) {
  return <span className={`simple-badge badge-${tone}`}>{children}</span>
}

export default SimpleBadge
