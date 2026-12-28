import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

const serviceLabels = {
  STANDARD: 'TIÊU CHUẨN',
  EXPRESS: 'NHANH',
  SAME_DAY: 'HỎA TỐC',
}

export default function WaybillPrintModal({ order, onClose }) {
  const [qrUrl, setQrUrl] = useState('')
  const [paperSize, setPaperSize] = useState('A6')

  useEffect(() => {
    if (!order?.trackingNumber) return
    const trackingUrl = `${window.location.origin}/tracking?track=${encodeURIComponent(order.trackingNumber)}`
    QRCode.toDataURL(trackingUrl, { width: 220, margin: 1 })
      .then(setQrUrl)
      .catch(() => setQrUrl(''))
  }, [order?.trackingNumber])

  if (!order) return null

  return (
    <div className="waybill-backdrop" role="dialog" aria-modal="true">
      <div className="waybill-dialog">
        <div className="waybill-toolbar no-print">
          <div>
            <strong>Xem trước tem vận đơn</strong>
            <div className="waybill-size-switch">
              <button
                type="button"
                className={paperSize === 'A6' ? 'is-active' : ''}
                onClick={() => setPaperSize('A6')}
              >
                Khổ A6 (100×150mm)
              </button>
              <button
                type="button"
                className={paperSize === 'K80' ? 'is-active' : ''}
                onClick={() => setPaperSize('K80')}
              >
                Khổ K80 (80mm)
              </button>
            </div>
          </div>
          <div className="user-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
            >
              Đóng
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => window.print()}
            >
              In tem ngay
            </button>
          </div>
        </div>

        <div
          className={`waybill-sheet waybill-sheet--${paperSize.toLowerCase()}`}
        >
          <div className="waybill-header">
            <div>
              <div className="waybill-brand">HN EXPRESS</div>
              <small>Chuyển phát nhanh</small>
            </div>
            <span className="waybill-service">
              {serviceLabels[order.serviceType] || order.serviceType}
            </span>
          </div>

          <div className="waybill-code-row">
            <div>
              <small>MÃ VẬN ĐƠN</small>
              <div className="waybill-tracking">{order.trackingNumber}</div>
              {order.shopOrderCode && (
                <div className="waybill-sub">
                  Mã shop: {order.shopOrderCode}
                </div>
              )}
              <div className="waybill-sub">
                Khối lượng: <strong>{Number(order.totalWeight)} kg</strong>
              </div>
            </div>
            {qrUrl && (
              <img
                className="waybill-qr"
                src={qrUrl}
                alt="QR tra cứu vận đơn"
              />
            )}
          </div>

          <div className="waybill-box">
            <small>NGƯỜI GỬI</small>
            <strong>
              {order.senderName} · {order.senderPhone}
            </strong>
            <div>{order.senderAddress}</div>
          </div>

          <div className="waybill-box waybill-box--receiver">
            <small>NGƯỜI NHẬN</small>
            <strong>
              {order.receiverName} · {order.receiverPhone}
            </strong>
            <div>{order.receiverAddress}</div>
          </div>

          <div className="waybill-footer">
            <div>
              <small>TIỀN THU HỘ (COD)</small>
              <div className="waybill-cod">
                {Number(order.codAmount).toLocaleString('vi-VN')} ₫
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <small>CƯỚC PHÍ</small>
              <strong>
                {Number(order.shippingFee).toLocaleString('vi-VN')} ₫
              </strong>
            </div>
          </div>

          <div className="waybill-note">
            <strong>Ghi chú:</strong> {order.note || 'Không có ghi chú'}
          </div>

          <div className="waybill-hint">
            Quét mã QR để tra cứu hành trình tại HN Express
          </div>
        </div>
      </div>
    </div>
  )
}
