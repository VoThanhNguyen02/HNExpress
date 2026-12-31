import { useEffect, useRef, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'
import { ChatIcon } from './Icons.jsx'

const STATUS_VI = {
  CREATED: 'Mới tạo',
  WAITING_PICKUP: 'Chờ lấy hàng',
  PICKED_UP: 'Đã lấy hàng',
  AT_ORIGIN_WAREHOUSE: 'Nhập kho nguồn',
  IN_TRANSIT: 'Đang trung chuyển',
  AT_DESTINATION_WAREHOUSE: 'Tới kho đích',
  OUT_FOR_DELIVERY: 'Đang giao hàng',
  DELIVERED: 'Giao thành công',
  DELIVERY_FAILED: 'Giao thất bại',
  RETURNING: 'Đang hoàn hàng',
  RETURNED: 'Đã hoàn hàng',
  CANCELLED: 'Đã hủy',
}

const QUICK_PROMPTS = [
  'Tính giá 2kg nhanh',
  'Quy trình đối soát COD?',
  'Giao thất bại mấy lần?',
  'Cách cập nhật SĐT?',
]

const CORNER_KEY = 'hnx_chat_corner'
const CORNER_MARGIN = 22
const MOBILE_MARGIN = 14
const CORNERS = ['bottom-right', 'bottom-left', 'top-right', 'top-left']

function getMargin() {
  return window.innerWidth <= 640 ? MOBILE_MARGIN : CORNER_MARGIN
}

function getFabSize() {
  return window.innerWidth <= 640 ? 50 : 56
}

function getCornerCoords(corner) {
  const margin = getMargin()
  const size = getFabSize()
  const isLeft = corner.includes('left')
  const isTop = corner.includes('top')
  return {
    x: isLeft ? margin : Math.max(margin, window.innerWidth - size - margin),
    y: isTop ? margin : Math.max(margin, window.innerHeight - size - margin),
  }
}

function nearestCorner(x, y) {
  const size = getFabSize()
  const cx = x + size / 2
  const cy = y + size / 2
  const horiz = cx < window.innerWidth / 2 ? 'left' : 'right'
  const vert = cy < window.innerHeight / 2 ? 'top' : 'bottom'
  return `${vert}-${horiz}`
}

function loadSavedCorner() {
  try {
    const saved = localStorage.getItem(CORNER_KEY)
    return CORNERS.includes(saved) ? saved : 'bottom-right'
  } catch {
    return 'bottom-right'
  }
}

function estimateFee(text) {
  const lower = text.toLowerCase()
  const kgMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*kg/)
  const weight = kgMatch
    ? Math.max(0.5, Number(kgMatch[1].replace(',', '.')))
    : 0.5
  let service = 'STANDARD'
  let label = 'Tiêu chuẩn'
  let base = 20000
  let step = 5000
  if (
    lower.includes('hỏa tốc') ||
    lower.includes('hoa toc') ||
    lower.includes('same_day')
  ) {
    service = 'SAME_DAY'
    label = 'Hỏa tốc'
    base = 48000
    step = 12000
  } else if (lower.includes('nhanh') || lower.includes('express')) {
    service = 'EXPRESS'
    label = 'Nhanh'
    base = 32000
    step = 8000
  }
  const extra = Math.max(0, Math.ceil((weight - 0.5) / 0.5))
  const total = base + extra * step
  return `📦 Tạm tính gói **${label}** (${service}) cho **${weight} kg**: **${total.toLocaleString('vi-VN')} ₫**\n(Chưa tính quy đổi D×R×C/6000 hoặc bảo hiểm 0.5% cho đơn ≥ 1.000.000₫).`
}

export default function ChatWidget({ onNavigate, onOpenProfile }) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [aiMode, setAiMode] = useState('auto')
  const [corner, setCorner] = useState(() => loadSavedCorner())
  const [dragPos, setDragPos] = useState(null)
  const [dragging, setDragging] = useState(false)
  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  })
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Chào cậu! Mình là trợ lý HN Express. Cậu có thể gõ mã vận đơn (ví dụ: HNX26122157F0FE), hỏi giá cước ("tính giá 2kg nhanh"), hoặc hỏi về COD / FAQ nhé!',
    },
  ])
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  function handleFabPointerDown(event) {
    if (event.button !== undefined && event.button !== 0 && event.pointerType === 'mouse') return
    const coords = getCornerCoords(corner)
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: coords.x,
      originY: coords.y,
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  function handleFabPointerMove(event) {
    const state = dragRef.current
    if (!state.active || state.pointerId !== event.pointerId) return
    const dx = event.clientX - state.startX
    const dy = event.clientY - state.startY
    if (!state.moved && Math.hypot(dx, dy) < 6) return
    state.moved = true
    if (!dragging) setDragging(true)

    const size = getFabSize()
    const nextX = Math.max(8, Math.min(window.innerWidth - size - 8, state.originX + dx))
    const nextY = Math.max(8, Math.min(window.innerHeight - size - 8, state.originY + dy))
    setDragPos({ x: nextX, y: nextY })
  }

  function handleFabPointerUp(event) {
    const state = dragRef.current
    if (!state.active || state.pointerId !== event.pointerId) return
    state.active = false
    event.currentTarget.releasePointerCapture?.(event.pointerId)

    if (state.moved && dragPos) {
      const snapped = nearestCorner(dragPos.x, dragPos.y)
      setCorner(snapped)
      try {
        localStorage.setItem(CORNER_KEY, snapped)
      } catch {
        // ignore storage errors
      }
      setDragPos(null)
      setDragging(false)
      return
    }

    setDragPos(null)
    setDragging(false)
    setOpen((v) => !v)
  }

  function handleFabPointerCancel() {
    dragRef.current.active = false
    setDragPos(null)
    setDragging(false)
  }

  async function buildReply(raw) {
    const text = raw.trim()
    const lower = text.toLowerCase()

    const codeMatch = text.toUpperCase().match(/\bHNX[A-Z0-9-]{6,35}\b/)
    if (codeMatch) {
      const code = codeMatch[0]
      try {
        const data = await apiRequest(
          `/api/tracking/${encodeURIComponent(code)}`,
        )
        const status = STATUS_VI[data.currentStatus] || data.currentStatus
        const shipper = data.assignedShipper
          ? `\n• Shipper: ${data.assignedShipper.fullName} (${data.assignedShipper.shipperCode})`
          : '\n• Shipper: Chưa phân công'
        return {
          text: `🔎 Kết quả vận đơn **${data.trackingNumber}**:\n• Trạng thái: **${status}**\n• Người nhận: ${data.receiverName} (${data.receiverPhone})\n• Khối lượng: ${Number(data.totalWeight)} kg${shipper}`,
          action: {
            label: 'Mở trang tra cứu →',
            onClick: () =>
              window.open(
                `/tracking?track=${encodeURIComponent(code)}`,
                '_blank',
              ),
          },
        }
      } catch {
        return {
          text: `Mình không tìm thấy vận đơn **${code}**. Cậu kiểm tra lại mã giúp mình nhé!`,
        }
      }
    }

    if (/(giá|cước|ship|kg|bao nhiêu tiền)/i.test(lower)) {
      return {
        text: estimateFee(text),
        action: {
          label: 'Tạo đơn ngay →',
          onClick: () => {
            setOpen(false)
            onNavigate?.('create-order')
          },
        },
      }
    }
    if (/(cod|đối soát|thu hộ|tiền)/i.test(lower)) {
      return {
        text: '💵 COD đối soát 2 bước: (1) Shipper thu tiền khi giao xong và nộp về công ty. (2) Kế toán xác nhận chuyển trả lại shop. Đơn từ 1.000.000₫ khai giá có phí bảo hiểm 0.5%.',
        action: {
          label: 'Xem FAQ →',
          onClick: () => {
            setOpen(false)
            onNavigate?.('faq')
          },
        },
      }
    }
    if (/(thất bại|hoàn hàng|3 lần|mấy lần)/i.test(lower)) {
      return {
        text: '🔁 Hệ thống hỗ trợ giao tối đa **3 lần**. Nếu lần 3 vẫn thất bại, đơn tự động chuyển sang **Đang hoàn hàng (RETURNING)**.',
      }
    }
    if (/(sđt|số điện thoại|hồ sơ|profile|điện thoại)/i.test(lower)) {
      return {
        text: '📱 Bạn cần cập nhật số điện thoại 10 chữ số (bắt đầu bằng 0) trong Hồ sơ cá nhân trước khi tạo đơn hàng.',
        action: {
          label: 'Mở Hồ sơ →',
          onClick: () => {
            setOpen(false)
            onOpenProfile?.()
          },
        },
      }
    }
    if (/(hủy|huỷ)/i.test(lower)) {
      return {
        text: '❌ Vào **Đơn hàng**, tích chọn các đơn chưa kết thúc rồi bấm nút **Hủy (N)** ở thanh công cụ phía trên bảng nhé.',
        action: {
          label: 'Tới Đơn hàng →',
          onClick: () => {
            setOpen(false)
            onNavigate?.('orders')
          },
        },
      }
    }
    if (/(qr|shipper|kích hoạt)/i.test(lower)) {
      return {
        text: '📲 Admin vào **Shipper → Tạo QR kích hoạt**. Mã QR dùng 1 lần (hạn 24h). Nếu test khác Wi-Fi thì nhớ dán link HTTPS tunnel vào ô URL trong popup QR!',
      }
    }
    return {
      text: 'Mình chưa hiểu rõ câu này lắm 😅 Cậu thử gõ:\n• Mã vận đơn (ví dụ: `HNX26122157F0FE`)\n• `"tính giá 2kg nhanh"`\n• `"COD"`, `"hủy đơn"`, `"cập nhật SĐT"`',
      action: {
        label: 'Xem toàn bộ FAQ →',
        onClick: () => {
          setOpen(false)
          onNavigate?.('faq')
        },
      },
    }
  }

  async function sendMessage(textToSend) {
    const clean = (textToSend ?? input).trim()
    if (!clean || sending) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text: clean }])
    setSending(true)
    try {
      const aiRes = await apiRequest('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: clean }),
      })
      if (aiRes?.mode === 'ai' && aiRes.reply) {
        setAiMode('ai')
        const wantsCreate = /(tạo đơn|lên đơn|giá|cước|phí)/i.test(clean)
        setMessages((prev) => [
          ...prev,
          {
            role: 'bot',
            text: aiRes.reply,
            ...(wantsCreate
              ? {
                  action: {
                    label: 'Tạo đơn ngay →',
                    onClick: () => {
                      setOpen(false)
                      onNavigate?.('create-order')
                    },
                  },
                }
              : {}),
          },
        ])
        setSending(false)
        return
      }
      setAiMode('fallback')
    } catch {
      setAiMode('fallback')
    }
    const reply = await buildReply(clean)
    setMessages((prev) => [...prev, { role: 'bot', ...reply }])
    setSending(false)
  }

  const widgetStyle = dragPos
    ? {
        left: `${dragPos.x}px`,
        top: `${dragPos.y}px`,
        right: 'auto',
        bottom: 'auto',
        transition: 'none',
      }
    : undefined

  return (
    <div
      className={`chat-widget is-${corner} ${dragging ? 'is-dragging' : ''}`}
      style={widgetStyle}
    >
      {open && (
        <section className="chat-panel" aria-label="Trợ lý HN Express">
          <header className="chat-head">
            <div>
              <strong>Trợ lý HN Express</strong>
              <small>
                <span className="chat-status-dot" />
                {aiMode === 'ai'
                  ? 'H&NAI · Trợ lý thông minh'
                  : 'Trực tuyến · Tra cứu đơn thật'}
              </small>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng chat"
            >
              ✕
            </button>
          </header>

          <div className="chat-body">
            {messages.map((m, idx) => (
              <div key={idx} className={`chat-bubble is-${m.role}`}>
                <p style={{ whiteSpace: 'pre-line', margin: 0 }}>
                  {m.text
                    .replace(/\*\*(.*?)\*\*/g, '$1')
                    .replace(/\*(.*?)\*/g, '$1')
                    .replace(/`/g, '')}
                </p>
                {m.action && (
                  <button
                    type="button"
                    className="chat-action-btn"
                    onClick={m.action.onClick}
                  >
                    {m.action.label}
                  </button>
                )}
              </div>
            ))}
            {sending && (
              <div className="chat-bubble is-bot">Đang kiểm tra dữ liệu...</div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="chat-chips">
            {QUICK_PROMPTS.map((q) => (
              <button key={q} type="button" onClick={() => sendMessage(q)}>
                {q}
              </button>
            ))}
          </div>

          <form
            className="chat-input-row"
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
          >
            <input
              type="text"
              placeholder="Gõ mã đơn hoặc câu hỏi..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" disabled={sending || !input.trim()}>
              Gửi
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="chat-fab"
        aria-label="Mở hoặc kéo di chuyển trợ lý HN Express"
        title="Bấm để mở · Giữ & kéo để đổi góc"
        onPointerDown={handleFabPointerDown}
        onPointerMove={handleFabPointerMove}
        onPointerUp={handleFabPointerUp}
        onPointerCancel={handleFabPointerCancel}
      >
        {open ? '✕' : <ChatIcon size={22} />}
      </button>
    </div>
  )
}
