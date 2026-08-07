import { useRef } from 'react'
import type { KeyboardEvent } from 'react'
import styles from './Tabs.module.css'

export interface TabItem {
  label: string
  value: string
}

export interface TabsProps {
  items: TabItem[]
  value: string
  onChange: (value: string) => void
  'aria-label'?: string
}

export function Tabs({
  items,
  value,
  onChange,
  'aria-label': ariaLabel,
}: TabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const focusTab = (index: number) => {
    const wrapped = (index + items.length) % items.length
    tabRefs.current[wrapped]?.focus()
    onChange(items[wrapped].value)
  }

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      focusTab(index + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focusTab(index - 1)
    }
  }

  return (
    <div className={styles.tablist} role="tablist" aria-label={ariaLabel}>
      {items.map((item, index) => {
        const selected = item.value === value
        return (
          <button
            key={item.value}
            ref={(node) => {
              tabRefs.current[index] = node
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={[styles.tab, selected ? styles.selected : null]
              .filter(Boolean)
              .join(' ')}
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
