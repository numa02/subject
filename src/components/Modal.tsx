import { useEffect, useId, useRef, useState } from 'react'
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
} from 'react'
import styles from './Modal.module.css'

export interface ModalProps {
  open: boolean
  size?: 'sm' | 'md'
  title: string
  onClose: () => void
  children: ReactNode
}

const CLOSE_TRANSITION_MS = 150

type Phase = 'closed' | 'open' | 'closing'

export function Modal({
  open,
  size = 'md',
  title,
  onClose,
  children,
}: ModalProps) {
  const [phase, setPhase] = useState<Phase>(open ? 'open' : 'closed')
  const dialogRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null
      setPhase('open')
      return
    }
    setPhase((current) => (current === 'closed' ? 'closed' : 'closing'))
    const timer = window.setTimeout(() => {
      setPhase('closed')
      previousFocusRef.current?.focus()
    }, CLOSE_TRANSITION_MS)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (phase === 'open') {
      dialogRef.current?.focus()
    }
  }, [phase])

  if (phase === 'closed') {
    return null
  }

  const handleOverlayClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      onClose()
      return
    }
    if (event.key !== 'Tab') return

    const container = dialogRef.current
    if (!container) return
    const focusable = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div
      className={styles.overlay}
      data-phase={phase}
      onClick={handleOverlayClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={[styles.dialog, styles[size]].join(' ')}
        onKeyDown={handleKeyDown}
      >
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  )
}
