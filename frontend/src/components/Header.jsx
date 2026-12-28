import { useEffect, useRef, useState } from 'react'
import UserMenu from './UserMenu.jsx'
import { apiRequest } from '../services/apiClient.js'

const pageMeta = {
  dashboard: {
    title: 'Tổng quan hệ thống',
    sub: 'Theo dõi vận hành giao nhận theo thời gian thực',
  },
  orders: {
    title: 'Quản lý đơn hàng',
    sub: 'Tra cứu, lọc và theo dõi toàn bộ vận đơn',
  },
  'create-order': {
    title: 'Tạo đơn hàng mới',
    sub: 'Điền thông tin gửi nhận và dịch vụ vận chuyển',
  },
  faq: {
    title: 'Trợ giúp & FAQ',
    sub: 'Câu hỏi thường gặp và hướng dẫn sử dụng HN Express',
  },
  'order-detail': {
    title: 'Chi tiết vận đơn',
    sub: 'Xem hành trình, tuyến kho, POD và in tem QR',
  },
  dispatch: {
    title: 'Điều phối đơn hàng',
    sub: 'Phân công đơn hàng và theo dõi tải shipper',
  },
  shippers: {
    title: 'Quản lý shipper',
    sub: 'Theo dõi trạng thái hoạt động và cấp mã QR',
  },
  warehouses: {
    title: 'Kho & Bưu cục',
    sub: 'Quản lý điểm giao nhận và quét nhập/xuất kho',
  },
  customers: {
    title: 'Quản lý khách hàng',
    sub: 'Danh sách shop gửi hàng, tổng đơn và COD',
  },
  cod: {
    title: 'COD & Đối soát',
    sub: 'Đối soát tiền thu hộ 2 bước từ shipper tới shop',
  },
  reports: {
    title: 'Báo cáo vận hành',
    sub: 'Sản lượng, doanh thu cước và chất lượng giao hàng',
  },
  users: {
    title: 'Tài khoản & phân quyền',
    sub: 'Quản lý nhân viên, vai trò và trạng thái khóa',
  },
}

export default function Header({
  onMenu,
  user,
  onLogout,
  onOpenProfile,
  onOpenChangePassword,
  currentPage,
  onPageChange,
}) {
  const [openBell, setOpenBell] = useState(false)
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(false)
  const bellRef = useRef(null)

  const roles = user?.roles || []
  const isStaff = roles.some((r) =>
    ['ADMIN', 'DISPATCHER', 'WAREHOUSE_STAFF'].includes(r),
  )
  const meta = pageMeta[currentPage] || pageMeta.dashboard

  async function loadAlerts() {
    setLoading(true)
    try {
      const data = await apiRequest('/api/dashboard/summary')
      const next = []
      if (!user?.phone) {
        next.push({
          id: 'missing-phone',
          tone: 'warn',
          title: 'Chưa cập nhật số điện thoại',
          desc: 'Bổ sung SĐT trong Hồ sơ cá nhân để tạo đơn hàng.',
          action: () => onOpenProfile?.(),
        })
      }
      if (isStaff && data.created > 0) {
        next.push({
          id: 'created',
          tone: 'info',
          title: `${data.created} đơn mới chờ phân công`,
          desc: 'Mở Điều phối để giao cho shipper gần nhất.',
          action: () => onPageChange?.('dispatch'),
        })
      }
      if (data.failedOrReturned > 0) {
        next.push({
          id: 'failed',
          tone: 'danger',
          title: `${data.failedOrReturned} đơn giao thất bại / hoàn`,
          desc: 'Kiểm tra lại để liên hệ khách giao lại.',
          action: () => onPageChange?.('orders'),
        })
      }
      if (data.todayOrders > 0) {
        next.push({
          id: 'today',
          tone: 'ok',
          title: `Hôm nay có ${data.todayOrders} đơn phát sinh`,
          desc: 'Xem chi tiết trong Dashboard tổng quan.',
          action: () => onPageChange?.('dashboard'),
        })
      }
      setAlerts(next)
    } catch {
      setAlerts([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAlerts()
  }, [currentPage, user?.phone])

  useEffect(() => {
    function handleOutside(event) {
      if (!bellRef.current?.contains(event.target)) setOpenBell(false)
    }
    function handleEsc(event) {
      if (event.key === 'Escape') setOpenBell(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [])

  return (
    <header className="topbar">
      <button className="menu-button" onClick={onMenu} aria-label="Mở menu">
        ☰
      </button>
      <div>
        <h1>{meta.title}</h1>
        <p>{meta.sub}</p>
      </div>
      <div className="topbar-actions">
        {currentPage !== 'create-order' && (
          <button
            type="button"
            className="primary-button header-create-btn"
            onClick={() => onPageChange?.('create-order')}
          >
            + Tạo đơn
          </button>
        )}
        <div className="notif-menu" ref={bellRef}>
          <button
            className="icon-button"
            type="button"
            aria-label="Thông báo"
            onClick={() => {
              const nextOpen = !openBell
              setOpenBell(nextOpen)
              if (nextOpen) loadAlerts()
            }}
          >
            ♢{alerts.length > 0 && <span className="notification-dot" />}
          </button>

          {openBell && (
            <div className="notif-popover" role="menu">
              <div className="notif-head">
                <strong>Thông báo</strong>
                <span>{alerts.length} mục</span>
              </div>
              {loading ? (
                <p className="notif-empty">Đang kiểm tra...</p>
              ) : alerts.length === 0 ? (
                <p className="notif-empty">Không có thông báo mới 🎉</p>
              ) : (
                <div className="notif-list">
                  {alerts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`notif-item is-${item.tone}`}
                      onClick={() => {
                        setOpenBell(false)
                        item.action?.()
                      }}
                    >
                      <strong>{item.title}</strong>
                      <span>{item.desc}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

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
