function FilterBar({ searchValue, onSearchChange, placeholder, children, onClear }) {
  return (
    <div className="shared-filter-bar">
      <label className="shared-search"><span>⌕</span><input value={searchValue} onChange={(event) => onSearchChange(event.target.value)} placeholder={placeholder} /></label>
      {children}
      {onClear && <button className="secondary-button" onClick={onClear}>Xóa lọc</button>}
    </div>
  )
}

export default FilterBar
