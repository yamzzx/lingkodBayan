interface FormFieldProps {
  name: string
  label: string
  placeholder?: string
  required?: boolean
}

const integerFields = new Set(['quantity', 'people', 'capacity'])

export function FormField({ name, label, placeholder = '', required = true }: FormFieldProps) {
  const isInteger = integerFields.has(name)

  return (
    <label className="block text-sm font-bold">
      {label}
      <input
        name={name}
        type={isInteger ? 'number' : 'text'}
        min={name === 'quantity' ? 0 : isInteger ? 1 : undefined}
        step={isInteger ? 1 : undefined}
        required={required}
        placeholder={placeholder}
        className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 outline-none focus:border-civic"
      />
    </label>
  )
}

interface SelectFieldProps {
  name: string
  label: string
  options: string[]
}

export function SelectField({ name, label, options }: SelectFieldProps) {
  return (
    <label className="block text-sm font-bold">
      {label}
      <select name={name} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3">
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}
