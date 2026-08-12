function PageHeader({ title, description, actionLabel, onAction }) {
  return (
    <div className="page-heading">
      <div><h2>{title}</h2><p>{description}</p></div>
      {actionLabel && <button className="primary-button" onClick={onAction}>+ {actionLabel}</button>}
    </div>
  )
}

export default PageHeader
