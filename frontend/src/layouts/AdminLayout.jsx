import { useState } from 'react'
import Header from '../components/Header.jsx'
import Sidebar from '../components/Sidebar.jsx'

function AdminLayout({
  children,
  currentPage,
  onPageChange,
  user,
  onLogout,
  onOpenProfile,
  onOpenChangePassword,
  onOpenSettings,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <div
      className={`admin-shell ${sidebarCollapsed ? 'admin-shell--sidebar-collapsed' : ''}`}
    >
      <Sidebar
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
        onToggleCollapsed={() => setSidebarCollapsed((current) => !current)}
        currentPage={currentPage}
        onPageChange={onPageChange}
        user={user}
        onLogout={onLogout}
      />
      <div className="admin-main">
        <Header
          onMenu={() => setSidebarOpen(true)}
          currentPage={currentPage}
          onPageChange={onPageChange}
          user={user}
          onLogout={onLogout}
          onOpenProfile={onOpenProfile}
          onOpenChangePassword={onOpenChangePassword}
          onOpenSettings={onOpenSettings}
        />
        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  )
}

export default AdminLayout
