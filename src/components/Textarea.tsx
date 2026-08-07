import { useId } from 'react'
import type { ChangeEvent } from 'react'
import { ErrorMessage } from './ErrorMessage'
import styles from './Textarea.module.css'

export interface TextareaProps {
  value: string
  rows?: number
  placeholder?: string
  // components.mdの状態一覧に"error"があるがprops表に無いため、Inputと同様に補って実装する
  error?: string
  disabled?: boolean
  onChange: (value: string) => void
  id?: string
  name?: string
}

export function Textarea({
  value,
  rows = 4,
  placeholder,
  error,
  disabled = false,
  onChange,
  id,
  name,
}: TextareaProps) {
  const generatedId = useId()
  const errorId = error ? `${generatedId}-error` : undefined

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    onChange(event.target.value)
  }

  return (
    <div className={styles.wrapper}>
      <textarea
        id={id}
        name={name}
        value={value}
        rows={rows}
        placeholder={placeholder}
        disabled={disabled}
        onChange={handleChange}
        className={[styles.textarea, error ? styles.error : null]
          .filter(Boolean)
          .join(' ')}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
      />
      {error ? <ErrorMessage message={error} id={errorId} /> : null}
    </div>
  )
}
