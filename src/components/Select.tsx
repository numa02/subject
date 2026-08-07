import type { ChangeEvent } from 'react'
import styles from './Select.module.css'

export interface SelectOption {
  label: string
  value: string
}

export interface SelectProps {
  value: string
  options: SelectOption[]
  disabled?: boolean
  onChange: (value: string) => void
  id?: string
  name?: string
  'aria-label'?: string
}

export function Select({
  value,
  options,
  disabled = false,
  onChange,
  id,
  name,
  'aria-label': ariaLabel,
}: SelectProps) {
  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    onChange(event.target.value)
  }

  return (
    <div className={styles.wrapper}>
      <select
        id={id}
        name={name}
        value={value}
        disabled={disabled || options.length === 0}
        onChange={handleChange}
        className={styles.select}
        aria-label={ariaLabel}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <svg
        className={styles.chevron}
        viewBox="0 0 16 16"
        aria-hidden="true"
        focusable="false"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M4.22 6.22a.75.75 0 0 1 1.06 0L8 8.94l2.72-2.72a.75.75 0 1 1 1.06 1.06l-3.25 3.25a.75.75 0 0 1-1.06 0L4.22 7.28a.75.75 0 0 1 0-1.06Z"
        />
      </svg>
    </div>
  )
}
