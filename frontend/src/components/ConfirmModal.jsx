import { useEffect } from 'react'

export default function ConfirmModal({
  open,
  title = 'Xác nhận',
  message = '',
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy) onCancel?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy, onCancel])

  if (!open) return null

  return (
    <div
      className="shipment-modal-overlay"
      onClick={() => !busy && onCancel?.()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="shipment-modal"
        style={{ maxWidth: 420, padding: 24 }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ margin: '0 0 8px' }}>{title}</h3>
        <p style={{ margin: '0 0 20px', color: '#475569', fontSize: 14, lineHeight: 1.55 }}>
          {message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button
            type="button"
            className="secondary-button"
            disabled={busy}
            onClick={onCancel}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className="primary-button"
            disabled={busy}
            onClick={onConfirm}
            style={
              danger
                ? {
                    background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                    boxShadow: '0 8px 18px rgba(220, 38, 38, 0.25)',
                  }
                : undefined
            }
          >
            {busy ? '...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
