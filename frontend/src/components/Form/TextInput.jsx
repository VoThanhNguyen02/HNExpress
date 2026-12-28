import FormField from './FormField.jsx'

function TextInput({ label, name, value, onChange, placeholder, required, error, type = 'text', inputMode }) {
  return <FormField label={label} required={required} error={error}><input type={type} name={name} value={value} onChange={onChange} placeholder={placeholder} inputMode={inputMode} /></FormField>
}

export default TextInput
