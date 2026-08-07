export type TableRow = Record<string, unknown>

/** rowIdの解決。getRowId未指定時はrow.idの文字列を、それも無ければindexを使う。 */
export function resolveRowId(
  row: TableRow,
  index: number,
  getRowId?: (row: TableRow, index: number) => string,
): string {
  if (getRowId) return getRowId(row, index)
  if (typeof row.id === 'string') return row.id
  return String(index)
}

/** render未指定のセルのデフォルト表示文字列。 */
export function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  return JSON.stringify(value)
}
