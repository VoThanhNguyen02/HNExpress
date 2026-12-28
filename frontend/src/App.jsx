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
import {
  getStoredSession,
  logout,
  updateStoredUser,
} from './services/authService.js'
import { disconnectRealtime } from './services/realtimeClient.js'
import RegisterPage from './pages/RegisterPage.jsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import CreateOrderPage from './pages/CreateOrderPage.jsx'
import OrderDetailPage from './pages/OrderDetailPage.jsx'
import TrackingPage from './pages/TrackingPage.jsx'
import UsersPage from './pages/UsersPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import ChangePasswordPage from './pages/ChangePasswordPage.jsx'
import AccountModal from './components/AccountModal.jsx'
import FaqPage from './pages/FaqPage.jsx'
import ChatWidget from './components/ChatWidget.jsx'

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [session, setSession] = useState(() => getStoredSession())
  const [authPage, setAuthPage] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    return window.location.pathname === '/tracking' || params.has('track')
      ? 'tracking'
      : 'login'
  })
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [ordersTabRequest, setOrdersTabRequest] = useState({ tab: 'all', key: 0 })
  const [accountModal, setAccountModal] = useState(null)

  function openOrdersWithTab(tab = 'all') {
    setOrdersTabRequest((prev) => ({ tab: tab || 'all', key: prev.key + 1 }))
    setCurrentPage('orders')
  }

  function handlePageChange(page) {
    if (page === 'orders') {
      setOrdersTabRequest((prev) => ({ tab: 'all', key: prev.key + 1 }))
    }
    setCurrentPage(page)
  }
  useEffect(() => {
    const clearSession = () => {
      disconnectRealtime()
      setSession(null)
    }
    window.addEventListener('hnexpress:unauthorized', clearSession)
    return () =>
      window.removeEventListener('hnexpress:unauthorized', clearSession)
  }, [])

  function handleLogout() {
    disconnectRealtime()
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

    if (authPage === 'tracking') {
      return (
        <TrackingPage
          onBackToLogin={() => {
            window.history.replaceState({}, '', '/')
            setAuthPage('login')
          }}
        />
      )
    }

    return (
      <LoginPage
        onLogin={setSession}
        onGoToRegister={() => setAuthPage('register')}
        onForgotPassword={() => setAuthPage('forgot-password')}
        onTrackOrder={() => setAuthPage('tracking')}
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
          initialTab={ordersTabRequest.tab}
          initialTabKey={ordersTabRequest.key}
          onCreateOrder={() => setCurrentPage('create-order')}
          onSelectOrder={(id) => {
            setSelectedOrderId(id)
            setCurrentPage('order-detail')
          }}
        />
      )
    }
    if (currentPage === 'dispatch') {
      return (
        <DispatchPage
          user={session?.user}
          onCreateOrder={() => setCurrentPage('create-order')}
          onViewShippers={() => setCurrentPage('shippers')}
        />
      )
    }
    if (currentPage === 'shippers') return <ShippersPage />
    if (currentPage === 'warehouses')
      return <WarehousesPage user={session?.user} />
    if (currentPage === 'customers')
      return <CustomersPage user={session?.user} />
    if (currentPage === 'cod') return <CodPage />
    if (currentPage === 'reports') return <ReportsPage />
    if (currentPage === 'users') return <UsersPage user={session?.user} />
    if (currentPage === 'faq') return <FaqPage />
    return (
      <DashboardPage
        user={session?.user}
        onCreateOrder={() => setCurrentPage('create-order')}
        onViewOrders={(tab) => openOrdersWithTab(tab)}
        onNavigate={setCurrentPage}
        onSelectOrder={(id) => {
          setSelectedOrderId(id)
          setCurrentPage('order-detail')
        }}
      />
    )
  }

  return (
    <ProtectedRoute
      isAuthenticated={Boolean(session)}
      fallback={renderAuthPage()}
    >
      <AdminLayout
        currentPage={currentPage}
        onPageChange={handlePageChange}
        user={session?.user}
        onLogout={handleLogout}
        onOpenProfile={() => setAccountModal('profile')}
        onOpenChangePassword={() => setAccountModal('change-password')}
      >
        {renderPage()}
      </AdminLayout>

      <AccountModal
        open={accountModal === 'profile'}
        onClose={() => setAccountModal(null)}
        maxWidth={600}
      >
        <ProfilePage
          onProfileUpdated={(partial) => {
            const updated = updateStoredUser(partial)
            if (updated) setSession(updated)
          }}
        />
      </AccountModal>
      <ChatWidget
        onNavigate={setCurrentPage}
        onOpenProfile={() => setAccountModal('profile')}
      />

      <AccountModal
        open={accountModal === 'change-password'}
        onClose={() => setAccountModal(null)}
        maxWidth={460}
      >
        <ChangePasswordPage />
      </AccountModal>
    </ProtectedRoute>
  )
}

export default App
