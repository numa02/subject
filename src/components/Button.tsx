import type { ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'text'
export type ButtonSize = 'md' | 'sm'

interface ButtonCommonProps {
  variant: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  loading?: boolean
  type?: ButtonHTMLAttributes<HTMLButtonElement>['type']
  onClick?: () => void
  children: ReactNode
}

// iconOnlyの場合、視覚的なラベルが無いためaria-labelを必須にする
export type ButtonProps =
  | (ButtonCommonProps & { iconOnly?: false })
  | (ButtonCommonProps & { iconOnly: true; 'aria-label': string })

export function Button(props: ButtonProps) {
  const {
    variant,
    size = 'md',
    disabled = false,
    loading = false,
    type = 'button',
    onClick,
    children,
  } = props
  const iconOnly = props.iconOnly ?? false
  const ariaLabel = props.iconOnly ? props['aria-label'] : undefined

  const className = [
    styles.button,
    styles[`variant-${variant}`],
    styles[`size-${size}`],
    iconOnly ? styles.iconOnly : null,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type={type}
      className={className}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
