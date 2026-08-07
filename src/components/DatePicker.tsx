import { useId } from 'react'
import type { ChangeEvent } from 'react'
import type { ISODate } from '../types/entities'
import { ErrorMessage } from './ErrorMessage'
import styles from './DatePicker.module.css'

interface DatePickerCommonProps {
  disabled?: boolean
  error?: string
  id?: string
}

export interface DateRangeValue {
  start: ISODate | null
  end: ISODate | null
}

// mode: "range" では単一のISODateでは表現できないため、
// componentsのprops表を拡張し、modeごとにvalue/onChangeの型を切り替える
export type DatePickerProps =
  | (DatePickerCommonProps & {
      mode?: 'single'
      value: ISODate | null
      onChange: (value: ISODate | null) => void
    })
  | (DatePickerCommonProps & {
      mode: 'range'
      value: DateRangeValue
      onChange: (value: DateRangeValue) => void
    })

function toInputValue(value: ISODate | null): string {
  return value ?? ''
}

function fromInputValue(raw: string): ISODate | null {
  return raw === '' ? null : raw
}

export function DatePicker(props: DatePickerProps) {
  const generatedId = useId()
  const errorId = props.error ? `${generatedId}-error` : undefined
  const disabled = props.disabled ?? false

  const inputClassName = [styles.input, props.error ? styles.error : null]
    .filter(Boolean)
    .join(' ')

  if (props.mode === 'range') {
    const { value, onChange } = props

    const handleStartChange = (event: ChangeEvent<HTMLInputElement>) => {
      onChange({ ...value, start: fromInputValue(event.target.value) })
    }
    const handleEndChange = (event: ChangeEvent<HTMLInputElement>) => {
      onChange({ ...value, end: fromInputValue(event.target.value) })
    }

    return (
      <div className={styles.wrapper}>
        <div className={styles.range}>
          <input
            type="date"
            aria-label="開始日"
            value={toInputValue(value.start)}
            disabled={disabled}
            onChange={handleStartChange}
            className={inputClassName}
            aria-invalid={props.error ? true : undefined}
            aria-describedby={errorId}
          />
          <span className={styles.rangeSeparator} aria-hidden="true">
            〜
          </span>
          <input
            type="date"
            aria-label="終了日"
            value={toInputValue(value.end)}
            disabled={disabled}
            onChange={handleEndChange}
            className={inputClassName}
            aria-invalid={props.error ? true : undefined}
            aria-describedby={errorId}
          />
        </div>
        {props.error ? (
          <ErrorMessage message={props.error} id={errorId} />
        ) : null}
      </div>
    )
  }

  const { value, onChange, id } = props
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(fromInputValue(event.target.value))
  }

  return (
    <div className={styles.wrapper}>
      <input
        id={id}
        type="date"
        value={toInputValue(value)}
        disabled={disabled}
        onChange={handleChange}
        className={inputClassName}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={errorId}
      />
      {props.error ? <ErrorMessage message={props.error} id={errorId} /> : null}
    </div>
  )
}
