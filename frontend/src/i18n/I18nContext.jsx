import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'hnx_lang'

const TRANSLATIONS = {
  vi: {
    'section.staff': 'QUẢN LÝ HỆ THỐNG',
    'section.customer': 'KÊNH KHÁCH HÀNG',
    'nav.dashboard': 'Dashboard',
    'nav.orders': 'Đơn hàng',
    'nav.createOrder': 'Tạo đơn mới',
    'nav.myOrders': 'Đơn của tôi',
    'nav.products': 'Sản phẩm (SKU)',
    'nav.requests': 'Yêu cầu / Khiếu nại',
    'nav.dispatch': 'Điều phối',
    'nav.fleet': 'Kho & Shipper',
    'nav.finance': 'Tài chính',
    'nav.people': 'Người dùng',
    'nav.support': 'Hỗ trợ',
    'nav.shippers': 'Shipper',
    'nav.warehouses': 'Kho / Bưu cục',
    'nav.customers': 'Khách hàng',
    'nav.cod': 'COD & Đối soát',
    'nav.reports': 'Báo cáo',
    'nav.users': 'Tài khoản & quyền',
    'nav.settings': 'Cài đặt',
    'nav.faq': 'Trợ giúp / FAQ',
    'header.createOrder': '+ Tạo đơn',
    'header.notifications': 'Thông báo',
    'header.items': 'mục',
    'header.checking': 'Đang kiểm tra...',
    'header.noNotif': 'Không có thông báo mới 🎉',
    'menu.profile': 'Thông tin tài khoản',
    'menu.changePassword': 'Đổi mật khẩu',
    'menu.settings': 'Cài đặt',
    'menu.logout': 'Đăng xuất',
    'page.dashboard.title': 'Tổng quan hệ thống',
    'page.dashboard.sub': 'Theo dõi vận hành giao nhận theo thời gian thực',
    'page.orders.title': 'Quản lý đơn hàng',
    'page.orders.sub': 'Tra cứu, lọc và theo dõi toàn bộ vận đơn',
    'page.create-order.title': 'Tạo đơn hàng mới',
    'page.create-order.sub': 'Điền thông tin gửi nhận và dịch vụ vận chuyển',
    'page.products.title': 'Danh mục sản phẩm (SKU)',
    'page.products.sub': 'Lưu sẵn thông số hàng hóa để chọn nhanh khi tạo đơn',
    'page.requests.title': 'Yêu cầu & Khiếu nại',
    'page.requests.sub': 'Gửi và theo dõi yêu cầu hỗ trợ vận đơn theo thời gian thực',
    'page.settings.title': 'Cài đặt hệ thống',
    'page.settings.sub': 'Chuyển đổi ngôn ngữ hiển thị và xem bảng giá vận chuyển',
    'page.faq.title': 'Trợ giúp & FAQ',
    'page.faq.sub': 'Câu hỏi thường gặp và hướng dẫn sử dụng HN Express',
    'page.order-detail.title': 'Chi tiết vận đơn',
    'page.order-detail.sub': 'Xem hành trình, tuyến kho, POD và in tem QR',
    'page.dispatch.title': 'Điều phối đơn hàng',
    'page.dispatch.sub': 'Phân công đơn hàng và theo dõi tải shipper',
    'page.shippers.title': 'Quản lý shipper',
    'page.shippers.sub': 'Theo dõi trạng thái hoạt động và cấp mã QR',
    'page.warehouses.title': 'Kho & Bưu cục',
    'page.warehouses.sub': 'Quản lý điểm giao nhận và quét nhập/xuất kho',
    'page.customers.title': 'Quản lý khách hàng',
    'page.customers.sub': 'Danh sách shop gửi hàng, tổng đơn và COD',
    'page.cod.title': 'COD & Đối soát',
    'page.cod.sub': 'Đối soát tiền thu hộ 2 bước từ shipper tới shop',
    'page.reports.title': 'Báo cáo vận hành',
    'page.reports.sub': 'Sản lượng, doanh thu cước và chất lượng giao hàng',
    'page.users.title': 'Tài khoản & phân quyền',
    'page.users.sub': 'Quản lý nhân viên, vai trò và trạng thái khóa',
    'settings.langTitle': 'Ngôn ngữ hiển thị',
    'settings.langSub': 'Áp dụng tức thì cho giao diện và lưu trên trình duyệt của bạn.',
    'settings.pricingTitle': 'Bảng giá vận chuyển',
    'settings.pricingSub': 'Tham khảo giá cơ bản, phí mỗi 0.5kg thêm và mức bảo hiểm đang áp dụng khi tạo đơn.',
    'settings.savePricing': 'Lưu bảng giá',
    'settings.saving': 'Đang lưu...',
    'settings.adminOnlyNote': 'Chỉ tài khoản ADMIN mới có quyền chỉnh sửa bảng giá vận chuyển.',
    'common.save': 'Lưu',
    'common.cancel': 'Hủy',
    'common.edit': 'Sửa',
    'common.delete': 'Xóa',
    'common.search': 'Tìm kiếm',
    'common.loading': 'Đang tải...',
  },
  en: {
    'section.staff': 'SYSTEM MANAGEMENT',
    'section.customer': 'CUSTOMER PORTAL',
    'nav.dashboard': 'Dashboard',
    'nav.orders': 'Orders',
    'nav.createOrder': 'New Order',
    'nav.myOrders': 'My Orders',
    'nav.products': 'Products (SKU)',
    'nav.requests': 'Requests / Claims',
    'nav.dispatch': 'Dispatch',
    'nav.fleet': 'Fleet & Hubs',
    'nav.finance': 'Finance',
    'nav.people': 'People & Roles',
    'nav.support': 'Support',
    'nav.shippers': 'Shippers',
    'nav.warehouses': 'Warehouses / Hubs',
    'nav.customers': 'Customers',
    'nav.cod': 'COD & Payouts',
    'nav.reports': 'Reports',
    'nav.users': 'Users & Roles',
    'nav.settings': 'Settings',
    'nav.faq': 'Help / FAQ',
    'header.createOrder': '+ New Order',
    'header.notifications': 'Notifications',
    'header.items': 'items',
    'header.checking': 'Checking...',
    'header.noNotif': 'No new notifications 🎉',
    'menu.profile': 'Account Profile',
    'menu.changePassword': 'Change Password',
    'menu.settings': 'Settings',
    'menu.logout': 'Log out',
    'page.dashboard.title': 'System Overview',
    'page.dashboard.sub': 'Track real-time logistics operations and KPIs',
    'page.orders.title': 'Order Management',
    'page.orders.sub': 'Search, filter and manage all shipments',
    'page.create-order.title': 'Create New Order',
    'page.create-order.sub': 'Enter sender, receiver and shipping service details',
    'page.products.title': 'Product Catalog (SKU)',
    'page.products.sub': 'Save item specs once and auto-fill when creating orders',
    'page.requests.title': 'Requests & Claims',
    'page.requests.sub': 'Submit and resolve shipment support tickets in real time',
    'page.settings.title': 'System Settings',
    'page.settings.sub': 'Switch display language and configure dynamic shipping rates',
    'page.faq.title': 'Help & FAQ',
    'page.faq.sub': 'Frequently asked questions and HN Express guides',
    'page.order-detail.title': 'Order Details',
    'page.order-detail.sub': 'View timeline, hub route, POD and print QR waybill',
    'page.dispatch.title': 'Order Dispatch',
    'page.dispatch.sub': 'Assign shipments and monitor shipper workload',
    'page.shippers.title': 'Shipper Management',
    'page.shippers.sub': 'Monitor working status and issue QR codes',
    'page.warehouses.title': 'Warehouses & Hubs',
    'page.warehouses.sub': 'Manage sorting centers and scan check-in/out',
    'page.customers.title': 'Customer Management',
    'page.customers.sub': 'Merchants, order volume and total COD',
    'page.cod.title': 'COD & Reconciliation',
    'page.cod.sub': 'Two-step cash-on-delivery reconciliation from shipper to shop',
    'page.reports.title': 'Operations Reports',
    'page.reports.sub': 'Volume, shipping revenue and delivery quality',
    'page.users.title': 'Users & Roles',
    'page.users.sub': 'Manage staff accounts, roles and active status',
    'settings.langTitle': 'Display Language',
    'settings.langSub': 'Applies instantly across the workspace and saves in your browser.',
    'settings.pricingTitle': 'Dynamic Shipping Rates',
    'settings.pricingSub': 'Admins can edit base rate, per-0.5kg step and insurance rules. Used directly in Create Order.',
    'settings.savePricing': 'Save rates',
    'settings.saving': 'Saving...',
    'settings.adminOnlyNote': 'Only ADMIN accounts can edit shipping rates.',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.edit': 'Edit',
    'common.delete': 'Delete',
    'common.search': 'Search',
    'common.loading': 'Loading...',
  },
}

const I18nContext = createContext({
  lang: 'vi',
  setLang: () => {},
  t: (key, fallback) => fallback || key,
})

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved === 'en' ? 'en' : 'vi'
    } catch {
      return 'vi'
    }
  })

  function setLang(next) {
    const normalized = next === 'en' ? 'en' : 'vi'
    setLangState(normalized)
    try {
      localStorage.setItem(STORAGE_KEY, normalized)
    } catch {
      // ignore storage errors
    }
  }

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: (key, fallback) => TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.vi[key] ?? fallback ?? key,
    }),
    [lang],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}
