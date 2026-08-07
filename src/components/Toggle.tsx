import styles from './Toggle.module.css'

export interface ToggleProps {
  checked: boolean
  labelOn: string
  labelOff: string
  disabled?: boolean
  onChange: (checked: boolean) => void
}

export function Toggle({
  checked,
  labelOn,
  labelOff,
  disabled = false,
  onChange,
}: ToggleProps) {
  const handleClick = () => {
    if (disabled) return
    onChange(!checked)
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={handleClick}
      className={[styles.toggle, checked ? styles.on : styles.off].join(' ')}
    >
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
      <span className={styles.label}>{checked ? labelOn : labelOff}</span>
    </button>
  )
}
