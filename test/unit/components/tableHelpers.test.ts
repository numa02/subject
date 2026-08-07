import { describe, expect, it } from 'vitest'
import {
  formatCellValue,
  resolveRowId,
} from '../../../src/components/tableHelpers'

describe('resolveRowId', () => {
  it('uses the custom getRowId when provided', () => {
    expect(resolveRowId({ id: 'ignored' }, 0, () => 'custom-id')).toBe(
      'custom-id',
    )
  })

  it('falls back to row.id when it is a string', () => {
    expect(resolveRowId({ id: 'row-1' }, 3)).toBe('row-1')
  })

  it('falls back to the index when row.id is missing or not a string', () => {
    expect(resolveRowId({}, 2)).toBe('2')
    expect(resolveRowId({ id: 42 }, 5)).toBe('5')
  })
})

describe('formatCellValue', () => {
  it('renders null/undefined as an empty string', () => {
    expect(formatCellValue(null)).toBe('')
    expect(formatCellValue(undefined)).toBe('')
  })

  it('renders strings and numbers as-is', () => {
    expect(formatCellValue('国語')).toBe('国語')
    expect(formatCellValue(3)).toBe('3')
  })

  it('renders booleans as literal text', () => {
    expect(formatCellValue(true)).toBe('true')
    expect(formatCellValue(false)).toBe('false')
  })

  it('falls back to JSON.stringify for other types', () => {
    expect(formatCellValue({ a: 1 })).toBe('{"a":1}')
  })
})
