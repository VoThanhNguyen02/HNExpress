import { useEffect, useRef, useState } from 'react'

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const initials = user?.name?.split(' ').slice(-2).map((part) => part[0]).join('').toUpperCase() || 'NV'

  useEffect(() => {
    function handlePointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false)
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  function handleLogout() {
    setOpen(false)
    onLogout()
  }

  return (
    <div className="user-menu" ref={menuRef}>
      <button
        className={`header-avatar ${open ? 'header-avatar--active' : ''}`}
        type="button"
        aria-label="Mở menu tài khoản"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {initials}
      </button>

      {open && (
        <div className="user-menu-popover" role="menu">
          <div className="user-menu-profile">
            <div className="user-menu-avatar">{initials}</div>
            <div>
              <strong>{user?.name || 'Nguyễn Văn A'}</strong>
              <span>{user?.email || 'admin@hnexpress.vn'}</span>
              <small>{user?.role || 'Administrator'}</small>
            </div>
          </div>

          <div className="user-menu-items">
            <button type="button" role="menuitem" disabled><span>♙</span> Thông tin tài khoản <small>Sắp có</small></button>
            <button type="button" role="menuitem" disabled><span>♢</span> Đổi mật khẩu <small>Sắp có</small></button>
            <button type="button" role="menuitem" disabled><span>⚙</span> Cài đặt <small>Sắp có</small></button>
          </div>

          <button className="user-menu-logout" type="button" role="menuitem" onClick={handleLogout}>
            <span>↪</span> Đăng xuất
          </button>
        </div>
      )}
    </div>
  )
}

export default UserMenu
