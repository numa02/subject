import type { KeyboardEvent, ReactNode } from 'react'
import styles from './Card.module.css'

export interface CardProps {
  clickable?: boolean
  onClick?: () => void
  children: ReactNode
}

export function Card({ clickable = false, onClick, children }: CardProps) {
  if (!clickable) {
    return <div className={styles.card}>{children}</div>
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onClick?.()
    }
  }

  return (
    <div
      className={[styles.card, styles.clickable].join(' ')}
      role="button"
      tabIndex={0}
      onClick={() => onClick?.()}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  )
}
