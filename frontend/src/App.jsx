import { useEffect, useState } from 'react'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080'

export default function App() {
  const [shipments, setShipments] = useState([])
  const [message, setMessage] = useState('Đang kết nối...')

  async function loadShipments() {
    try {
      const response = await fetch(`${apiUrl}/api/shipments`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      setShipments(await response.json())
      setMessage('Hệ thống đã kết nối')
    } catch (error) {
      setMessage(`Chưa kết nối được backend: ${error.message}`)
    }
  }

  useEffect(() => { loadShipments() }, [])

  return (
    <main>
      <section className="hero">
        <p className="eyebrow">GIAO HÀNG NHANH & AN TOÀN</p>
        <h1>HNExpress</h1>
        <p>Khung dự án React + ASP.NET Core + MySQL đã sẵn sàng.</p>
        <span className="status">{message}</span>
      </section>
      <section className="card">
        <div className="title-row">
          <h2>Đơn vận chuyển</h2>
          <button onClick={loadShipments}>Làm mới</button>
        </div>
        {shipments.length === 0
          ? <p className="empty">Chưa có đơn nào. API đang sẵn sàng nhận dữ liệu.</p>
          : <ul>{shipments.map(item => <li key={item.id}><strong>{item.trackingNumber}</strong> — {item.status}</li>)}</ul>}
      </section>
    </main>
  )
}

