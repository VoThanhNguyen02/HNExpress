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

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')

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

  return (
    <AdminLayout currentPage={currentPage} onPageChange={setCurrentPage}>
      {renderPage()}
    </AdminLayout>
  )
}

export default App
