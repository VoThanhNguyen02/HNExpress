import SimpleBadge from '../components/Common/SimpleBadge.jsx'
import ManagementPage from '../shared/layouts/featurePage/ManagementPage.jsx';

const rows = [
  { 
    id: 'SHP001', 
    name: 'Nguyễn Văn A', 
    phone: '0901 234 567', 
    area: 'Quận 1, Quận 3', 
    orders: 125, 
    success: '97,8%', 
    status: 'ready' 
  },
  { 
    id: 'SHP002', 
    name: 'Trần Văn B', 
    phone: '0902 345 678', 
    area: 'Tân Bình, Phú Nhuận', 
    orders: 115, 
    success: '96,4%', 
    status: 'delivering' 
  },
  { 
    id: 'SHP003', 
    name: 'Lê Văn C', 
    phone: '0903 456 789', 
    area: 'Bình Thạnh, Gò Vấp', 
    orders: 112, 
    success: '95,9%', 
    status: 'ready' 
  },
  { 
    id: 'SHP004', 
    name: 'Phạm Văn D', 
    phone: '0904 567 890', 
    area: 'Quận 7, Nhà Bè', 
    orders: 105, 
    success: '94,6%', 
    status: 'offline' 
  },
]

const config = {
  title: 'Quản lý shipper', 
  description: 'Theo dõi nhân sự giao hàng và hiệu suất vận hành', 
  actionLabel: 'Thêm shipper', 
  rowKey: 'id', 
  rows,
  searchKeys: ['id', 'name', 'phone', 'area'], 
  searchPlaceholder: 'Tìm tên, mã hoặc số điện thoại', 
  emptyTitle: 'Không tìm thấy shipper',
  statuses: [
    { 
      value: 'ready', 
      label: 'Sẵn sàng' 
    }, 
    { 
      value: 'delivering', 
      label: 'Đang giao' 
    }, 
    { 
      value: 'offline', 
      label: 'Ngoại tuyến'
    }
  ],
  formTitle: 'Thêm shipper mới', 
  formDescription: 'Nhập thông tin nhân sự giao hàng.', 
  submitLabel: 'Thêm shipper',
  formFields: [
    { 
      name: 'name', 
      label: 'Họ và tên', 
      required: true, 
      placeholder: 'Nguyễn Văn A' 
    }, 
    { 
      name: 'phone', 
      label: 'Số điện thoại', 
      required: true, 
      placeholder: '09xx xxx xxx' 
    }, 
    { 
      name: 'area', 
      label: 'Khu vực phụ trách', 
      required: true, 
      placeholder: 'Quận 1, Quận 3' 
    }, 
    { 
      name: 'status', 
      label: 'Trạng thái', 
      type: 'select', 
      required: true, 
      defaultValue: 'ready', 
      options: [
        { 
          value: 'ready', 
          label: 'Sẵn sàng' 
        }, 
        { 
          value: 'offline', 
          label: 'Ngoại tuyến' 
        }
      ] 
    }
  ],

  createRow: (values, count) => (
    { 
      id: `SHP${String(count + 1).padStart(3, '0')}`, 
      ...values, 
      orders: 0, 
      success: '0%' 
    }
  ),
  metrics: [
    { 
      icon: '♙', 
      label: 'Tổng shipper', 
      value: '46', 
      note: '+3 tháng này', 
      tone: 'blue' 
    }, 
    { 
      icon: '✓', 
      label: 'Đang hoạt động', 
      value: '32', 
      note: '69,5%', 
      tone: 'green' 
    }, 
    { 
      icon: '▤', 
      label: 'Đơn hôm nay', 
      value: '1.248', 
      note: '+8,4%', 
      tone: 'purple' 
    }, 
    { 
      icon: '★', 
      label: 'Tỷ lệ thành công', 
      value: '96,2%', 
      note: '+1,3%', 
      tone: 'orange' 
    }
  ],
  columns: [
    { 
      key: 'id', 
      label: 'Mã shipper' 
    }, 
    { 
      key: 'name', 
      label: 'Họ và tên' 
    }, 
    { 
      key: 'phone', 
      label: 'Số điện thoại' 
    }, 
    { 
      key: 'area', 
      label: 'Khu vực phụ trách' 
    }, 
    { 
      key: 'orders', 
      label: 'Đơn hoàn thành' 
    }, 
    { 
      key: 'success', 
      label: 'Tỷ lệ thành công' 
    }, 
    { 
      key: 'status', 
      label: 'Trạng thái', 
      render: (row) => 
        <SimpleBadge  
          tone={row.status === 'ready' 
            ? 'green' 
            : row.status === 'delivering' ? 'blue' : 'gray'}
        >
          {row.status === 'ready' 
            ? 'Sẵn sàng' 
            : row.status === 'delivering' ? 'Đang giao' : 'Ngoại tuyến'
          }
        </SimpleBadge> 
    }, 
    { 
      key: 'action', 
      label: 'Thao tác', 
      render: () => <button className="row-action">•••</button> 
    }
  ],
}

const ShippersPage = () => { return <ManagementPage config={config} /> };
export default ShippersPage
