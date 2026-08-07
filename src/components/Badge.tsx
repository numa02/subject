import styles from './Badge.module.css'

export type BadgeVariant = 'neutral' | 'info' | 'success' | 'warning'

export interface BadgeProps {
  variant: BadgeVariant
  label: string
}

export function Badge({ variant, label }: BadgeProps) {
  return (
    <span className={[styles.badge, styles[variant]].join(' ')}>{label}</span>
  )
}
