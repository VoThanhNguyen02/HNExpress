import { useState } from 'react'
import AdminLayout from './layouts/AdminLayout.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import DispatchPage from './pages/DispatchPage.jsx'
import OrdersPage from './pages/OrdersPage.jsx'
import ShippersPage from './pages/ShippersPage.jsx'
import WarehousesPage from './pages/WarehousesPage.jsx'
import CustomersPage from './pages/CustomersPage.jsx'
import CodPage from './pages/CodPage.jsx'
import ReportsPage from './pages/ReportsPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ProtectedRoute from './components/Auth/ProtectedRoute.jsx'
import { getStoredSession, logout } from './services/authService.js'

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [session, setSession] = useState(() => getStoredSession())

  function handleLogout() {
    logout()
    setSession(null)
    setCurrentPage('dashboard')
  }

  function renderPage() {
    if (currentPage === 'orders') return <OrdersPage />
    if (currentPage === 'dispatch') return <DispatchPage />
    if (currentPage === 'shippers') return <ShippersPage />
    if (currentPage === 'warehouses') return <WarehousesPage />
    if (currentPage === 'customers') return <CustomersPage />
    if (currentPage === 'cod') return <CodPage />
    if (currentPage === 'reports') return <ReportsPage />
    return <DashboardPage />
  }

  return <ProtectedRoute isAuthenticated={Boolean(session)} fallback={<LoginPage onLogin={setSession} />}>
    <AdminLayout currentPage={currentPage} onPageChange={setCurrentPage} user={session?.user} onLogout={handleLogout}>
      {renderPage()}
    </AdminLayout>
  </ProtectedRoute>
}

export default App
