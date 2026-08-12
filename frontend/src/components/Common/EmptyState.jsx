function EmptyState({ title = 'Chưa có dữ liệu', description = 'Dữ liệu sẽ xuất hiện tại đây.' }) {
  return <div className="empty-state"><span>⌑</span><h3>{title}</h3><p>{description}</p></div>
}

export default EmptyState
