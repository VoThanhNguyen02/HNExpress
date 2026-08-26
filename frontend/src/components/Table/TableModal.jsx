import React from 'react'

const TableModal = () => {
  return (
    <>
      <div className="order-table-wrap">
        <table className="orders-table">
          <thead>
            <tr>
              <th>
                <input type="checkbox" aria-label="chọn tất cả" />
              </th>
              <th>Mã Vận đơn</th>
              <th>Người nhận</th>
              <th>Địa chỉ hành chính</th>
              <th>Nội dung hàng hóa</th>
              <th>Thời gian tạo đơn</th>
              <th>Trọng lượng</th>
              <th>Cước phí</th>
              <th>CoD</th>
              <th>Trạng Thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filterOrders.map((order) => (
              <tr key={Orders.code}>
                <td>
                  <input type=" checkbox" aria-label={'Chọn ${order.code}'} />
                </td>
                <td>
                  <strong className="tracking-code">{order.code}</strong>
                </td>
                <td>
                  <button className="row-action">•••</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filterOrders.lenght === 0 && (
          <div className="empty-orders">
            <div className="empty-box">⌑</div>
            <h3>Tạm thời chưa có dữ liệu</h3>
            <p>Hãy thay đổi bộ lọc hoặc tạo đơn hàng mới.</p>
          </div>
        )}
      </div>
    </>
  )
}

export default TableModal
