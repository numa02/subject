import { useId } from 'react'
import type { ChangeEvent } from 'react'
import { ErrorMessage } from './ErrorMessage'
import styles from './Input.module.css'

export type InputType = 'text' | 'number' | 'password'

export interface InputProps {
  type: InputType
  value: string
  placeholder?: string
  error?: string
  disabled?: boolean
  onChange: (value: string) => void
  id?: string
  name?: string
}

export function Input({
  type,
  value,
  placeholder,
  error,
  disabled = false,
  onChange,
  id,
  name,
}: InputProps) {
  const generatedId = useId()
  const errorId = error ? `${generatedId}-error` : undefined

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value)
  }

  return (
    <div className={styles.wrapper}>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={handleChange}
        className={[styles.input, error ? styles.error : null]
          .filter(Boolean)
          .join(' ')}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
      />
      {error ? <ErrorMessage message={error} id={errorId} /> : null}
    </div>
  )
}
