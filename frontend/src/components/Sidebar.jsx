import hnExpressLogo from '../assets/hn-express-logo.png'

const navigation = [
  { id: 'dashboard', icon: '▦', label: 'Dashboard' },
  { id: 'orders', icon: '▤', label: 'Đơn hàng', customerLabel: 'Đơn của tôi' },
  { id: 'dispatch', icon: '⌁', label: 'Điều phối', staffOnly: true },
  { id: 'shippers', icon: '♙', label: 'Shipper', staffOnly: true },
  { id: 'warehouses', icon: '⌂', label: 'Kho / Bưu cục', staffOnly: true },
  { id: 'customers', icon: '♧', label: 'Khách hàng', staffOnly: true },
  { id: 'cod', icon: '₫', label: 'COD & Đối soát', staffOnly: true },
  { id: 'reports', icon: '◫', label: 'Báo cáo', staffOnly: true },
  { id: 'users', icon: '⚙', label: 'Tài khoản & quyền', adminOnly: true },
  { id: 'faq', icon: '?', label: 'Trợ giúp / FAQ' },
]
function Sidebar({
  open,
  collapsed,
  onClose,
  onToggleCollapsed,
  currentPage,
  onPageChange,
  user,
  onLogout,
}) {
  const initials =
    user?.name
      ?.split(' ')
      .slice(-2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'NV'
  const roles = user?.roles || []
  const isAdmin = roles.includes('ADMIN')
  const isStaff = roles.some((r) =>
    ['ADMIN', 'DISPATCHER', 'WAREHOUSE_STAFF'].includes(r),
  )
  const visibleNavigation = navigation
    .filter(
      (item) => (!item.adminOnly || isAdmin) && (!item.staffOnly || isStaff),
    )
    .map((item) => ({
      ...item,
      label: !isStaff && item.customerLabel ? item.customerLabel : item.label,
    }))

  function handleNavigation(pageId) {
    if (visibleNavigation.some((item) => item.id === pageId))
      onPageChange(pageId)
    onClose()
  }
  return (
    <>
      {open && (
        <button
          className="sidebar-backdrop"
          aria-label="Đóng menu"
          onClick={onClose}
        />
      )}
      <aside
        className={`sidebar ${open ? 'sidebar--open' : ''} ${collapsed ? 'sidebar--collapsed' : ''}`}
      >
        <button
          className="sidebar-collapse-button"
          type="button"
          aria-label={
            collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'
          }
          title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
          onClick={onToggleCollapsed}
        >
          {collapsed ? '›' : '‹'}
        </button>
        <div className="brand">
          <div className="brand-logo-wrap">
            <img className="brand-logo" src={hnExpressLogo} alt="HN Express" />
          </div>
          <small>Logistics Management</small>
        </div>
        <div className="sidebar-section-label">
          {isStaff ? 'QUẢN LÝ HỆ THỐNG' : 'KÊNH KHÁCH HÀNG'}
        </div>
        <nav className="sidebar-nav">
          {visibleNavigation.map((item) => (
            <button
              key={item.id}
              className={currentPage === item.id ? 'active' : ''}
              title={collapsed ? item.label : undefined}
              onClick={() => handleNavigation(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-avatar">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user?.name || 'Avatar'}
                className="avatar-photo"
              />
            ) : (
              initials
            )}
          </div>
          <div>
            <strong>{user?.name || 'Nguyễn Văn A'}</strong>
            <small>{user?.role || 'Administrator'}</small>
          </div>
          <button
            className="sidebar-logout"
            type="button"
            title="Đăng xuất"
            aria-label="Đăng xuất"
            onClick={onLogout}
          >
            ↪
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
