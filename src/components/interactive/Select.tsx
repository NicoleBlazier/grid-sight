import { useId } from 'react'
import type { SelectHTMLAttributes } from 'react'
export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}
export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label: string
  options: readonly SelectOption[]
  hint?: string
  error?: string
}
export function Select({ label, options, hint, error, id, ...props }: SelectProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <div className="gs-field">
      <label htmlFor={fieldId}>{label}</label>
      <select
        {...props}
        id={fieldId}
        aria-invalid={!!error || undefined}
        aria-describedby={error || hint ? `${fieldId}-help` : undefined}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      {(error || hint) && (
        <small id={`${fieldId}-help`} className={error ? 'gs-field-error' : 'gs-muted'}>
          {error || hint}
        </small>
      )}
    </div>
  )
}
