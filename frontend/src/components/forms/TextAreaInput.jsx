import FormField from './FormField.jsx'

function TextAreaInput({ label, name, value, onChange, placeholder, required, error, rows = 3 }) {
  return <FormField label={label} required={required} error={error}><textarea name={name} value={value} onChange={onChange} placeholder={placeholder} rows={rows} /></FormField>
}

export default TextAreaInput
