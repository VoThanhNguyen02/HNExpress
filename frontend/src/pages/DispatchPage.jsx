import { useMemo, useState } from 'react'

const waitingOrders = [
  { code: 'HNEXP0000130', route: 'HCM → Hà Nội', hub: 'Kho HCM - 01', cod: 520000, priority: 'Gấp' },
  { code: 'HNEXP0000131', route: 'HCM → Đà Nẵng', hub: 'Kho HCM - 01', cod: 180000, priority: 'Thường' },
  { code: 'HNEXP0000132', route: 'Hà Nội → Hải Phòng', hub: 'Kho Hà Nội - 02', cod: 0, priority: 'Thường' },
  { code: 'HNEXP0000133', route: 'HCM → Cần Thơ', hub: 'Kho HCM - 01', cod: 340000, priority: 'Gấp' },
]

const shippers = [
  { id: 1, name: 'Nguyễn Văn A', area: 'Quận 1, Quận 3', current: 8, capacity: 12, status: 'Sẵn sàng' },
  { id: 2, name: 'Trần Văn B', area: 'Tân Bình, Phú Nhuận', current: 10, capacity: 12, status: 'Đang giao' },
  { id: 3, name: 'Lê Văn C', area: 'Bình Thạnh, Gò Vấp', current: 6, capacity: 10, status: 'Sẵn sàng' },
  { id: 4, name: 'Phạm Văn D', area: 'Quận 7, Nhà Bè', current: 12, capacity: 12, status: 'Đầy tải' },
]

function DispatchPage() {
  const [selectedOrder, setSelectedOrder] = useState('')
  const [selectedShipper, setSelectedShipper] = useState('')
  const [hub, setHub] = useState('all')
  const [message, setMessage] = useState('')

  const visibleOrders = useMemo(
    () => waitingOrders.filter((order) => hub === 'all' || order.hub === hub),
    [hub],
  )

  function assignOrder() {
    if (!selectedOrder || !selectedShipper) {
      setMessage('Vui lòng chọn một đơn hàng và một shipper.')
      return
    }
    const shipper = shippers.find((item) => item.id === Number(selectedShipper))
    setMessage(`Đã phân đơn ${selectedOrder} cho ${shipper.name}.`)
  }

  return (
    <section className="dispatch-page">
      <div className="page-heading">
        <div><h2>Điều phối đơn hàng</h2><p>Phân công đơn theo kho, tuyến đường và tải của shipper</p></div>
        <button className="primary-button">+ Tạo chuyến giao</button>
      </div>

      <div className="dispatch-stats">
        <article><span className="dispatch-stat-icon blue">▤</span><div><small>Chờ phân công</small><strong>48</strong></div><em>+6 hôm nay</em></article>
        <article><span className="dispatch-stat-icon purple">⌁</span><div><small>Đang thực hiện</small><strong>126</strong></div><em>12 tuyến</em></article>
        <article><span className="dispatch-stat-icon green">♙</span><div><small>Shipper sẵn sàng</small><strong>32</strong></div><em>trên 46 người</em></article>
        <article><span className="dispatch-stat-icon orange">◷</span><div><small>Đơn sắp trễ SLA</small><strong>9</strong></div><em className="danger-text">Cần xử lý</em></article>
      </div>

      <div className="dispatch-layout">
        <article className="panel dispatch-orders-panel">
          <div className="panel-heading"><div><h3>Đơn chờ phân công</h3><p>Chọn một đơn để tiến hành điều phối</p></div><span className="panel-chip">{visibleOrders.length} đơn</span></div>
          <div className="dispatch-filter-row">
            <label><span>Kho / Bưu cục</span><select value={hub} onChange={(event) => setHub(event.target.value)}><option value="all">Tất cả kho</option><option value="Kho HCM - 01">Kho HCM - 01</option><option value="Kho Hà Nội - 02">Kho Hà Nội - 02</option></select></label>
            <label><span>Tuyến đường</span><select><option>Tất cả tuyến</option><option>HCM → Hà Nội</option><option>HCM → Đà Nẵng</option></select></label>
          </div>
          <div className="dispatch-order-list">
            {visibleOrders.map((order) => (
              <label key={order.code} className={`dispatch-order ${selectedOrder === order.code ? 'selected' : ''}`}>
                <input type="radio" name="dispatch-order" value={order.code} checked={selectedOrder === order.code} onChange={(event) => setSelectedOrder(event.target.value)} />
                <div><strong>{order.code}</strong><span>{order.route}</span></div>
                <div><small>{order.hub}</small><strong>{order.cod.toLocaleString('vi-VN')} ₫ COD</strong></div>
                <span className={`priority priority-${order.priority === 'Gấp' ? 'urgent' : 'normal'}`}>{order.priority}</span>
              </label>
            ))}
          </div>
        </article>

        <article className="panel dispatch-assign-panel">
          <div className="panel-heading"><div><h3>Phân công shipper</h3><p>Chọn người phù hợp với tuyến giao</p></div></div>
          <label className="assign-field"><span>Đơn đã chọn</span><strong>{selectedOrder || 'Chưa chọn đơn'}</strong></label>
          <label className="assign-field"><span>Chọn shipper</span><select value={selectedShipper} onChange={(event) => setSelectedShipper(event.target.value)}><option value="">Chọn shipper</option>{shippers.filter((shipper) => shipper.status !== 'Đầy tải').map((shipper) => <option key={shipper.id} value={shipper.id}>{shipper.name} — {shipper.current}/{shipper.capacity} đơn</option>)}</select></label>
          <label className="assign-field"><span>Ghi chú điều phối</span><textarea rows="4" placeholder="Nhập ghi chú cho shipper..." /></label>
          {message && <p className={`assign-message ${message.startsWith('Đã') ? 'success' : ''}`}>{message}</p>}
          <button className="primary-button assign-button" onClick={assignOrder}>Phân đơn</button>
        </article>

        <article className="panel dispatch-shippers-panel">
          <div className="panel-heading"><div><h3>Shipper đang hoạt động</h3><p>Theo dõi tải giao hàng hiện tại</p></div><button className="text-button">Xem tất cả →</button></div>
          <div className="shipper-capacity-list">
            {shippers.map((shipper) => {
              const percent = Math.round((shipper.current / shipper.capacity) * 100)
              return <div key={shipper.id} className="shipper-capacity"><div className="shipper-avatar">{shipper.name.split(' ').slice(-2).map((word) => word[0]).join('')}</div><div className="shipper-info"><strong>{shipper.name}</strong><span>{shipper.area}</span><div className="capacity-track"><i style={{ width: `${percent}%` }} /></div></div><div className="capacity-value"><strong>{shipper.current}/{shipper.capacity}</strong><span className={`shipper-state state-${shipper.status === 'Sẵn sàng' ? 'ready' : shipper.status === 'Đầy tải' ? 'full' : 'busy'}`}>{shipper.status}</span></div></div>
            })}
          </div>
        </article>
      </div>
    </section>
  )
}

export default DispatchPage
