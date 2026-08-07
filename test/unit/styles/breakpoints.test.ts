import { describe, expect, it } from 'vitest'
import {
  BREAKPOINT_DESKTOP,
  BREAKPOINT_TABLET,
  BREAKPOINT_WIDE,
} from '../../../src/styles/breakpoints'

describe('breakpoints', () => {
  it('matches the values defined in docs/design/design-system.md', () => {
    expect(BREAKPOINT_TABLET).toBe(768)
    expect(BREAKPOINT_DESKTOP).toBe(1024)
    expect(BREAKPOINT_WIDE).toBe(1440)
  })

  it('is ordered from narrowest to widest', () => {
    expect(BREAKPOINT_TABLET).toBeLessThan(BREAKPOINT_DESKTOP)
    expect(BREAKPOINT_DESKTOP).toBeLessThan(BREAKPOINT_WIDE)
  })
})
