import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

export function SelectField({ id, label, value, options, onChange, icon }: {
  id: string
  label: string
  value: string
  options: readonly { id: string; label: string }[]
  onChange: (value: string) => void
  icon?: ReactNode
}) {
  return (
    <div className="select-field">
      <label htmlFor={id}>{icon}{label}</label>
      <div className="select-wrap">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </div>
    </div>
  )
}
