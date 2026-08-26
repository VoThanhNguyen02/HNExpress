function FormField({ label, required = false, error, children }) {
  return (
    <label className="form-control">
      <span>{label}{required && <b> *</b>}</span>
      {children}
      {error && <small className="form-error">{error}</small>}
    </label>
  )
}

export default FormField
