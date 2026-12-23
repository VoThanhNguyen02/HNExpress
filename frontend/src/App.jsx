import { useState, useEffect } from 'react'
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
import RegisterPage from './pages/RegisterPage.jsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import CreateOrderPage from './pages/CreateOrderPage.jsx'
import OrderDetailPage from './pages/OrderDetailPage.jsx'

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [session, setSession] = useState(() => getStoredSession())
  const [authPage, setAuthPage] = useState('login')
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  useEffect(() => {
    const clearSession = () => setSession(null)
    window.addEventListener('hnexpress:unauthorized', clearSession)
    return () =>
      window.removeEventListener('hnexpress:unauthorized', clearSession)
  }, [])

  function handleLogout() {
    logout()
    setSession(null)
    setCurrentPage('dashboard')
  }

  function renderAuthPage() {
    if (authPage === 'register') {
      return <RegisterPage onBackToLogin={() => setAuthPage('login')} />
    }

    if (authPage === 'forgot-password') {
      return <ForgotPasswordPage onBackToLogin={() => setAuthPage('login')} />
    }

    return (
      <LoginPage
        onLogin={setSession}
        onGoToRegister={() => setAuthPage('register')}
        onForgotPassword={() => setAuthPage('forgot-password')}
      />
    )
  }

  function renderPage() {
    if (currentPage === 'create-order') {
      return <CreateOrderPage onCancel={() => setCurrentPage('orders')} />
    }
    if (currentPage === 'order-detail' && selectedOrderId) {
      return (
        <OrderDetailPage
          orderId={selectedOrderId}
          user={session?.user}
          onBack={() => setCurrentPage('orders')}
        />
      )
    }
    if (currentPage === 'orders') {
      return (
        <OrdersPage
          onCreateOrder={() => setCurrentPage('create-order')}
          onSelectOrder={(id) => {
            setSelectedOrderId(id)
            setCurrentPage('order-detail')
          }}
        />
      )
    }
    if (currentPage === 'dispatch') return <DispatchPage />
    if (currentPage === 'shippers') return <ShippersPage />
    if (currentPage === 'warehouses') return <WarehousesPage user={session?.user} />
    if (currentPage === 'customers') return <CustomersPage />
    if (currentPage === 'cod') return <CodPage />
    if (currentPage === 'reports') return <ReportsPage />
    return <DashboardPage />
  }

  return (
    <ProtectedRoute
      isAuthenticated={Boolean(session)}
      fallback={renderAuthPage()}
    >
      <AdminLayout
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        user={session?.user}
        onLogout={handleLogout}
      >
        {renderPage()}
      </AdminLayout>
    </ProtectedRoute>
  )
}

export default App
