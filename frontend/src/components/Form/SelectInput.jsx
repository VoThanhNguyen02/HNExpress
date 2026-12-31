import FormField from './FormField.jsx'

function SelectInput({ label, name, value, onChange, options, required, error, placeholder = 'Vui lòng chọn' }) {
  return <FormField label={label} required={required} error={error}><select name={name} value={value} onChange={onChange}><option value="">{placeholder}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></FormField>
}

export default SelectInput
