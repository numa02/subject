import type { ReactNode } from 'react'
import { Button } from './Button'
import styles from './Banner.module.css'

export type BannerVariant = 'info' | 'warning' | 'error'

export interface BannerProps {
  variant: BannerVariant
  dismissible?: boolean
  onDismiss?: () => void
  children: ReactNode
}

export function Banner({
  variant,
  dismissible = false,
  onDismiss,
  children,
}: BannerProps) {
  return (
    <div
      className={[styles.banner, styles[variant]].join(' ')}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      <p className={styles.message}>{children}</p>
      {dismissible ? (
        <Button
          variant="text"
          size="sm"
          iconOnly
          aria-label="閉じる"
          onClick={() => onDismiss?.()}
        >
          <svg
            className={styles.closeIcon}
            viewBox="0 0 16 16"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M3.28 3.22a.75.75 0 0 1 1.06 0L8 6.94l3.66-3.72a.75.75 0 1 1 1.08 1.04L9.06 8l3.68 3.74a.75.75 0 1 1-1.08 1.04L8 9.06l-3.66 3.72a.75.75 0 0 1-1.08-1.04L6.94 8 3.26 4.26a.75.75 0 0 1 .02-1.04Z" />
          </svg>
        </Button>
      ) : null}
    </div>
  )
}
