import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { GlobeIcon, LockIcon, LogOutIcon, SettingsIcon, UserIcon } from './Icons.jsx'

function UserMenu({
  user,
  onLogout,
  onOpenProfile,
  onOpenChangePassword,
  onOpenSettings,
}) {
  const { lang, setLang, t } = useI18n()
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const initials =
    user?.name
      ?.split(' ')
      .slice(-2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'NV'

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
        {user?.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user?.name || 'Avatar'}
            className="avatar-photo"
          />
        ) : (
          initials
        )}
      </button>

      {open && (
        <div className="user-menu-popover" role="menu">
          <div className="user-menu-profile">
            <div className="user-menu-avatar">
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
              <span>{user?.email || 'admin@hnexpress.vn'}</span>
              <small>{user?.role || 'Administrator'}</small>
            </div>
          </div>

          <div className="user-menu-items">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onOpenProfile?.()
              }}
            >
              <span className="user-menu-ico"><UserIcon size={16} /></span> {t('menu.profile')}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onOpenChangePassword?.()
              }}
            >
              <span className="user-menu-ico"><LockIcon size={16} /></span> {t('menu.changePassword')}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onOpenSettings?.()
              }}
            >
              <span className="user-menu-ico"><SettingsIcon size={16} /></span> {t('menu.settings')}
            </button>
            <div className="user-menu-lang-row">
              <span className="user-menu-lang-label">
                <GlobeIcon size={15} />
                {lang === 'en' ? 'Language' : 'Ngôn ngữ'}
              </span>
              <div className="lang-pill-group">
                <button
                  type="button"
                  className={lang === 'vi' ? 'lang-pill is-active' : 'lang-pill'}
                  onClick={() => setLang('vi')}
                >
                  VI
                </button>
                <button
                  type="button"
                  className={lang === 'en' ? 'lang-pill is-active' : 'lang-pill'}
                  onClick={() => setLang('en')}
                >
                  EN
                </button>
              </div>
            </div>
          </div>

          <button
            className="user-menu-logout"
            type="button"
            role="menuitem"
            onClick={handleLogout}
          >
            <span className="user-menu-ico"><LogOutIcon size={16} /></span> {t('menu.logout')}
          </button>
        </div>
      )}
    </div>
  )
}

export default UserMenu
