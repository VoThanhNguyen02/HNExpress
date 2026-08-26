import FormField from './FormField.jsx'

function TextInput({ label, name, value, onChange, placeholder, required, error, type = 'text' }) {
  return <FormField label={label} required={required} error={error}><input type={type} name={name} value={value} onChange={onChange} placeholder={placeholder} /></FormField>
}

export default TextInput
