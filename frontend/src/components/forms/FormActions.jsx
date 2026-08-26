function FormActions({ onCancel, submitLabel = 'Lưu thông tin', loading = false }) {
  return <div className="form-actions"><button type="button" className="secondary-button" onClick={onCancel}>Hủy</button><button type="submit" className="primary-button" disabled={loading}>{loading ? 'Đang lưu...' : submitLabel}</button></div>
}

export default FormActions
