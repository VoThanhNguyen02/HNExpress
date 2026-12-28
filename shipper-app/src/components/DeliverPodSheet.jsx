import { useEffect, useRef, useState } from 'react'

function formatMoney(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} ₫`
}

function compressPhoto(file, maxSide = 960, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Không đọc được ảnh đã chọn.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('File đã chọn không phải ảnh hợp lệ.'))
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const width = Math.max(1, Math.round(img.width * scale))
        const height = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

export default function DeliverPodSheet({ order, busy, mode = 'deliver', onCancel, onConfirm }) {
  const isReturn = mode === 'return'
  const fileRef = useRef(null)
  const canvasRef = useRef(null)
  const drawingRef = useRef(false)
  const lastPointRef = useRef(null)

  const [photoUrl, setPhotoUrl] = useState('')
  const [hasSignature, setHasSignature] = useState(false)
  const [note, setNote] = useState(
    isReturn ? 'Đã hoàn trả hàng tận tay người gửi' : 'Đã giao tận tay người nhận',
  )
  const [localError, setLocalError] = useState('')
  const [compressing, setCompressing] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    const rect = canvas.getBoundingClientRect()
    canvas.width = Math.max(260, Math.round(rect.width * ratio))
    canvas.height = Math.round(150 * ratio)
    const ctx = canvas.getContext('2d')
    ctx.scale(ratio, ratio)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, rect.width, 150)
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
  }, [])

  function getPoint(event) {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    }
  }

  function handlePointerDown(event) {
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    drawingRef.current = true
    lastPointRef.current = getPoint(event)
  }

  function handlePointerMove(event) {
    if (!drawingRef.current) return
    event.preventDefault()
    const ctx = canvasRef.current.getContext('2d')
    const pt = getPoint(event)
    const prev = lastPointRef.current || pt
    ctx.beginPath()
    ctx.moveTo(prev.x, prev.y)
    ctx.lineTo(pt.x, pt.y)
    ctx.stroke()
    lastPointRef.current = pt
    if (!hasSignature) setHasSignature(true)
  }

  function handlePointerUp() {
    drawingRef.current = false
    lastPointRef.current = null
  }

  function clearSignature() {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, rect.width, 150)
    setHasSignature(false)
  }

  async function handlePickPhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setLocalError('')
    if (!file.type.startsWith('image/')) {
      setLocalError('Vui lòng chọn hoặc chụp một file ảnh.')
      return
    }
    setCompressing(true)
    try {
      const dataUrl = await compressPhoto(file)
      setPhotoUrl(dataUrl)
    } catch (err) {
      setLocalError(err.message)
    } finally {
      setCompressing(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    setLocalError('')
    const signatureUrl = hasSignature
      ? canvasRef.current?.toDataURL('image/png')
      : null
    onConfirm({
      note: note.trim() || (isReturn ? 'Đã hoàn trả cho người gửi' : 'Đã giao cho người nhận'),
      proofImageUrl: photoUrl || null,
      signatureUrl,
    })
  }

  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <form className="sheet pod-sheet" onSubmit={handleSubmit}>
        <div className="pod-head">
          <div>
            <h3>{isReturn ? 'Xác nhận hoàn trả người gửi' : 'Xác nhận giao thành công'}</h3>
            <p className="muted">
              {order.trackingNumber}
              {!isReturn && order.codAmount > 0 ? ` · Thu COD ${formatMoney(order.codAmount)}` : ''}
              {isReturn ? ` · Trả về: ${order.senderName}` : ''}
            </p>
          </div>
          <button type="button" className="pod-close" onClick={onCancel} aria-label="Đóng">
            ✕
          </button>
        </div>

        <div className="pod-section">
          <div className="pod-label-row">
            <strong>1. Ảnh bằng chứng giao hàng</strong>
            {photoUrl && (
              <button type="button" className="pod-link danger" onClick={() => setPhotoUrl('')}>
                Xóa ảnh
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={handlePickPhoto}
          />
          {photoUrl ? (
            <div className="pod-preview">
              <img src={photoUrl} alt="Ảnh giao hàng" />
              <button
                type="button"
                className="btn btn-soft pod-retake"
                onClick={() => fileRef.current?.click()}
              >
                Chụp lại
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="pod-camera-btn"
              disabled={compressing}
              onClick={() => fileRef.current?.click()}
            >
              <span>📷</span>
              <strong>{compressing ? 'Đang xử lý ảnh...' : 'Chụp / chọn ảnh kiện hàng'}</strong>
              <small>Chụp rõ gói hàng &amp; vị trí giao để chống khiếu nại</small>
            </button>
          )}
        </div>

        <div className="pod-section">
          <div className="pod-label-row">
            <strong>2. Chữ ký người nhận (tùy chọn)</strong>
            {hasSignature && (
              <button type="button" className="pod-link" onClick={clearSignature}>
                Ký lại
              </button>
            )}
          </div>
          <div className="pod-sig-wrap">
            <canvas
              ref={canvasRef}
              className="pod-canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            />
            {!hasSignature && (
              <span className="pod-sig-placeholder">Ký tay trực tiếp tại đây</span>
            )}
          </div>
        </div>

        <label className="field">
          <span>3. Ghi chú giao hàng</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ví dụ: Giao tận tay, gửi bảo vệ..."
          />
        </label>

        {localError && <p className="alert">{localError}</p>}

        <div className="action-grid">
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={busy}>
            Hủy
          </button>
          <button type="submit" className="btn btn-success" disabled={busy || compressing}>
            {busy ? 'Đang gửi...' : isReturn ? '↩ Hoàn tất trả shop' : '✓ Hoàn tất giao'}
          </button>
        </div>
      </form>
    </div>
  )
}
