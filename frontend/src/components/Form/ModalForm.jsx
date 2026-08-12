import { useEffect } from 'react'

function ModalForm({ open, title, description, children, onClose }) {
  useEffect(() => {
    function handleEscape(event) { if (event.key === 'Escape') onClose() }
    if (open) document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [open, onClose])

  if (!open) return null
  return <div className="modal-backdrop" role="presentation" onMouseDown={onClose}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={(event) => event.stopPropagation()}><div className="modal-heading"><div><h2 id="modal-title">{title}</h2><p>{description}</p></div><button type="button" onClick={onClose} aria-label="Đóng">×</button></div>{children}</section></div>
}

export default ModalForm
