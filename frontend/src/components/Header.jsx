import UserMenu from './UserMenu.jsx'

export default function Header({ onMenu, user, onLogout, onOpenProfile, onOpenChangePassword }) {
  return (
    <header className="topbar">
      <button className="menu-button" onClick={onMenu} aria-label="Mở menu">
        ☰
      </button>
      <div>
        <h1>Tổng quan hệ thống</h1>
        <p>Theo dõi vận hành giao nhận theo thời gian thực</p>
      </div>
      <div className="topbar-actions">
        <label className="date-filter">
          <span>◷</span>
          <select defaultValue="today">
            <option value="today">Hôm nay</option>
            <option value="week">7 ngày qua</option>
            <option value="month">30 ngày qua</option>
          </select>
        </label>
        <button className="icon-button" aria-label="Thông báo">
          ♢<span className="notification-dot" />
        </button>
        <UserMenu
          user={user}
          onLogout={onLogout}
          onOpenProfile={onOpenProfile}
          onOpenChangePassword={onOpenChangePassword}
        />
      </div>
    </header>
  )
}
