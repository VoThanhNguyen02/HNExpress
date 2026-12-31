import hnExpressLogo from '../assets/hn-express-logo.png'
import { useI18n } from '../i18n/I18nContext.jsx'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DashboardIcon,
  DispatchIcon,
  FinanceIcon,
  FleetIcon,
  LogOutIcon,
  OrdersIcon,
  PeopleIcon,
  PlusCircleIcon,
  ShieldIcon,
  SupportIcon,
  TagIcon,
  WarehouseIcon,
} from './Icons.jsx'

const staffNavigation = [
  { id: 'dashboard', Icon: DashboardIcon, key: 'nav.dashboard', match: ['dashboard'] },
  {
    id: 'orders',
    Icon: OrdersIcon,
    key: 'nav.orders',
    match: ['orders', 'products', 'create-order', 'order-detail'],
  },
  { id: 'dispatch', Icon: DispatchIcon, key: 'nav.dispatch', match: ['dispatch'] },
  { id: 'shippers', Icon: FleetIcon, key: 'nav.shippers', match: ['shippers'] },
  { id: 'warehouses', Icon: WarehouseIcon, key: 'nav.warehouses', match: ['warehouses'] },
  { id: 'cod', Icon: FinanceIcon, key: 'nav.cod', match: ['cod', 'reports'] },
  { id: 'customers', Icon: PeopleIcon, key: 'nav.customers', match: ['customers'] },
  { id: 'users', Icon: ShieldIcon, key: 'nav.users', adminOnly: true, match: ['users'] },
  { id: 'requests', Icon: SupportIcon, key: 'nav.support', match: ['requests', 'faq'] },
]

const customerNavigation = [
  { id: 'dashboard', Icon: DashboardIcon, key: 'nav.dashboard', match: ['dashboard'] },
  { id: 'create-order', Icon: PlusCircleIcon, key: 'nav.createOrder', match: ['create-order'] },
  {
    id: 'orders',
    Icon: OrdersIcon,
    key: 'nav.myOrders',
    match: ['orders', 'order-detail'],
  },
  { id: 'products', Icon: TagIcon, key: 'nav.products', match: ['products'] },
  { id: 'requests', Icon: SupportIcon, key: 'nav.support', match: ['requests', 'faq'] },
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
  const { t } = useI18n()
  const initials =
    user?.name
      ?.split(' ')
      .slice(-2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'NV'
  const roles = user?.roles || []
  const isStaff = roles.some((r) =>
    ['ADMIN', 'DISPATCHER', 'WAREHOUSE_STAFF'].includes(r),
  )
  const isAdmin = roles.includes('ADMIN')
  const visibleNavigation = (isStaff ? staffNavigation : customerNavigation)
    .filter((item) => !item.adminOnly || isAdmin)
    .map((item) => ({
      ...item,
      label: t(item.key, item.key === 'nav.createOrder' ? 'Tạo đơn mới' : item.key),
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
          {collapsed ? <ChevronRightIcon size={16} /> : <ChevronLeftIcon size={16} />}
        </button>
        <div className="brand">
          <div className="brand-logo-wrap">
            <img className="brand-logo" src={hnExpressLogo} alt="HN Express" />
          </div>
          <small>Logistics Management</small>
        </div>
        <div className="sidebar-section-label">
          {isStaff ? t('section.staff') : t('section.customer')}
        </div>
        <nav className="sidebar-nav">
          {visibleNavigation.map((item) => {
            const isActive = item.match.includes(currentPage)
            const Icon = item.Icon
            return (
              <button
                key={item.id}
                className={isActive ? 'active' : ''}
                title={collapsed ? item.label : undefined}
                onClick={() => handleNavigation(item.id)}
              >
                <span className="nav-icon"><Icon size={18} /></span>
                <span className="nav-label">{item.label}</span>
              </button>
            )
          })}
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
            title={t('menu.logout')}
            aria-label={t('menu.logout')}
            onClick={onLogout}
          >
            <LogOutIcon size={17} />
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
