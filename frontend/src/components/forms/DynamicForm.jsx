import { useMemo, useState } from 'react'
import FormActions from './FormActions.jsx'
import SelectInput from './SelectInput.jsx'
import TextAreaInput from './TextAreaInput.jsx'
import TextInput from './TextInput.jsx'

function DynamicForm({ fields, onCancel, onSubmit, submitLabel }) {
  const initialValues = useMemo(() => Object.fromEntries(fields.map((field) => [field.name, field.defaultValue ?? ''])), [fields])
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})

  function handleChange(event) { setValues((current) => ({ ...current, [event.target.name]: event.target.value })) }
  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    fields.forEach((field) => { if (field.required && !String(values[field.name]).trim()) nextErrors[field.name] = `${field.label} là bắt buộc.` })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) onSubmit(values)
  }

  return <form className="dynamic-form" onSubmit={handleSubmit}><div className="form-grid">{fields.map((field) => {
    const props = { key: field.name, label: field.label, name: field.name, value: values[field.name], onChange: handleChange, placeholder: field.placeholder, required: field.required, error: errors[field.name] }
    if (field.type === 'select') return <SelectInput {...props} options={field.options} />
    if (field.type === 'textarea') return <TextAreaInput {...props} rows={field.rows} />
    return <TextInput {...props} type={field.type} />
  })}</div><FormActions onCancel={onCancel} submitLabel={submitLabel} /></form>
}

export default DynamicForm
