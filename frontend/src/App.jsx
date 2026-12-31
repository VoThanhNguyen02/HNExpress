import { lazy, Suspense, useState, useEffect } from 'react'
import LoginPage from './pages/LoginPage.jsx'
import ProtectedRoute from './components/Auth/ProtectedRoute.jsx'
import { API_URL } from './services/apiClient.js'
import {
  getStoredSession,
  logout,
  updateStoredUser,
} from './services/authService.js'
import AccountModal from './components/AccountModal.jsx'
import PageTabsBar from './components/PageTabsBar.jsx'
import { useI18n } from './i18n/I18nContext.jsx'

const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'))
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'))
const TrackingPage = lazy(() => import('./pages/TrackingPage.jsx'))

function closeRealtimeIfLoaded() {
  import('./services/realtimeClient.js')
    .then((m) => m.disconnectRealtime())
    .catch(() => {})
}

const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'))
const DispatchPage = lazy(() => import('./pages/DispatchPage.jsx'))
const OrdersPage = lazy(() => import('./pages/OrdersPage.jsx'))
const ShippersPage = lazy(() => import('./pages/ShippersPage.jsx'))
const WarehousesPage = lazy(() => import('./pages/WarehousesPage.jsx'))
const CustomersPage = lazy(() => import('./pages/CustomersPage.jsx'))
const CodPage = lazy(() => import('./pages/CodPage.jsx'))
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx'))
const CreateOrderPage = lazy(() => import('./pages/CreateOrderPage.jsx'))
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage.jsx'))
const UsersPage = lazy(() => import('./pages/UsersPage.jsx'))
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'))
const ChangePasswordPage = lazy(() => import('./pages/ChangePasswordPage.jsx'))
const FaqPage = lazy(() => import('./pages/FaqPage.jsx'))
const ProductsPage = lazy(() => import('./pages/ProductsPage.jsx'))
const RequestsPage = lazy(() => import('./pages/RequestsPage.jsx'))
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'))
const ChatWidget = lazy(() => import('./components/ChatWidget.jsx'))

function PageLoader() {
  return (
    <div style={{ padding: '32px 16px', textAlign: 'center', color: '#64748b', fontSize: 13 }}>
      Đang tải...
    </div>
  )
}

function App() {
  const { t } = useI18n()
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
      closeRealtimeIfLoaded()
      setSession(null)
    }
    window.addEventListener('hnexpress:unauthorized', clearSession)
    return () =>
      window.removeEventListener('hnexpress:unauthorized', clearSession)
  }, [])

  // Pre-warm sleeping cloud backend (Render Free) while user is on Login screen
  useEffect(() => {
    if (session) return
    const host = window.location.hostname
    if (host === 'localhost' || host === '127.0.0.1') return
    fetch(`${API_URL}/health`, { method: 'GET', mode: 'cors' }).catch(() => {})
  }, [session])

  function handleLogout() {
    closeRealtimeIfLoaded()
    logout()
    setSession(null)
    setCurrentPage('dashboard')
  }

  function renderAuthPage() {
    if (authPage === 'register') {
      return (
        <Suspense fallback={<PageLoader />}>
          <RegisterPage onBackToLogin={() => setAuthPage('login')} />
        </Suspense>
      )
    }

    if (authPage === 'forgot-password') {
      return (
        <Suspense fallback={<PageLoader />}>
          <ForgotPasswordPage onBackToLogin={() => setAuthPage('login')} />
        </Suspense>
      )
    }

    if (authPage === 'tracking') {
      return (
        <Suspense fallback={<PageLoader />}>
          <TrackingPage
            onBackToLogin={() => {
              window.history.replaceState({}, '', '/')
              setAuthPage('login')
            }}
          />
        </Suspense>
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
    const roles = session?.user?.roles || []
    const isAdmin = roles.includes('ADMIN')
    const isStaff = roles.some((r) =>
      ['ADMIN', 'DISPATCHER', 'WAREHOUSE_STAFF'].includes(r),
    )

    if (currentPage === 'orders' || currentPage === 'products') {
      if (!isStaff) {
        return currentPage === 'orders' ? (
          <OrdersPage
            initialTab={ordersTabRequest.tab}
            initialTabKey={ordersTabRequest.key}
            onCreateOrder={() => setCurrentPage('create-order')}
            onSelectOrder={(id) => {
              setSelectedOrderId(id)
              setCurrentPage('order-detail')
            }}
          />
        ) : (
          <ProductsPage user={session?.user} />
        )
      }
      return (
        <>
          <PageTabsBar
            activeId={currentPage}
            onChange={handlePageChange}
            tabs={[
              { id: 'orders', label: t('nav.orders') },
              { id: 'products', label: t('nav.products') },
            ]}
          />
          {currentPage === 'orders' ? (
            <OrdersPage
              initialTab={ordersTabRequest.tab}
              initialTabKey={ordersTabRequest.key}
              onCreateOrder={() => setCurrentPage('create-order')}
              onSelectOrder={(id) => {
                setSelectedOrderId(id)
                setCurrentPage('order-detail')
              }}
            />
          ) : (
            <ProductsPage user={session?.user} />
          )}
        </>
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
    if (currentPage === 'warehouses') return <WarehousesPage user={session?.user} />
    if (currentPage === 'cod' || currentPage === 'reports') {
      return (
        <>
          <PageTabsBar
            activeId={currentPage}
            onChange={handlePageChange}
            tabs={[
              { id: 'cod', label: t('nav.cod') },
              { id: 'reports', label: t('nav.reports') },
            ]}
          />
          {currentPage === 'cod' ? <CodPage /> : <ReportsPage />}
        </>
      )
    }
    if (currentPage === 'customers') return <CustomersPage user={session?.user} />
    if (currentPage === 'users' && isAdmin) return <UsersPage user={session?.user} />
    if (currentPage === 'settings') return <SettingsPage user={session?.user} />
    if (currentPage === 'requests' || currentPage === 'faq') {
      return (
        <>
          <PageTabsBar
            activeId={currentPage}
            onChange={handlePageChange}
            tabs={[
              { id: 'requests', label: t('nav.requests') },
              { id: 'faq', label: t('nav.faq') },
            ]}
          />
          {currentPage === 'requests' ? (
            <RequestsPage user={session?.user} />
          ) : (
            <FaqPage />
          )}
        </>
      )
    }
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
      <Suspense fallback={<PageLoader />}>
        <AdminLayout
          currentPage={currentPage}
          onPageChange={handlePageChange}
          user={session?.user}
          onLogout={handleLogout}
          onOpenProfile={() => setAccountModal('profile')}
          onOpenChangePassword={() => setAccountModal('change-password')}
          onOpenSettings={() => handlePageChange('settings')}
        >
          <Suspense fallback={<PageLoader />}>{renderPage()}</Suspense>
        </AdminLayout>
      </Suspense>

      <AccountModal
        open={accountModal === 'profile'}
        onClose={() => setAccountModal(null)}
        maxWidth={600}
      >
        <Suspense fallback={<PageLoader />}>
          <ProfilePage
            onProfileUpdated={(partial) => {
              const updated = updateStoredUser(partial)
              if (updated) setSession(updated)
            }}
          />
        </Suspense>
      </AccountModal>
      <Suspense fallback={null}>
        <ChatWidget
          onNavigate={setCurrentPage}
          onOpenProfile={() => setAccountModal('profile')}
        />
      </Suspense>

      <AccountModal
        open={accountModal === 'change-password'}
        onClose={() => setAccountModal(null)}
        maxWidth={460}
      >
        <Suspense fallback={<PageLoader />}>
          <ChangePasswordPage />
        </Suspense>
      </AccountModal>
    </ProtectedRoute>
  )
}

export default App
