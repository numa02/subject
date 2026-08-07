import type { ReactNode } from 'react'
import { formatCellValue, resolveRowId, type TableRow } from './tableHelpers'
import styles from './Table.module.css'

export interface TableCellContext {
  rowId: string
  onRowAction?: (action: string) => void
}

export interface TableColumn {
  key: string
  label: string
  // 未指定時はrow[key]をそのまま表示する。指定すると入力欄等を差し込めるため
  // 「グリッド型(編集可能セル)」もこの1コンポーネントで表現できる
  render?: (row: TableRow, context: TableCellContext) => ReactNode
}

export interface TableProps {
  columns: TableColumn[]
  rows: TableRow[]
  onRowAction?: (rowId: string, action: string) => void
  // 未指定時はrow.id(文字列の場合)、無ければindexを使う
  getRowId?: (row: TableRow, index: number) => string
  // 生徒名簿のCSVインポート等、エラー行を視覚的に区別するための任意フック
  getRowVariant?: (row: TableRow) => 'default' | 'error'
}

export function Table({
  columns,
  rows,
  onRowAction,
  getRowId,
  getRowVariant,
}: TableProps) {
  if (rows.length === 0) {
    return null
  }

  const hasVariantColumn = Boolean(getRowVariant)

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            {hasVariantColumn ? (
              <th scope="col" className={styles.variantHeader}>
                <span className={styles.visuallyHidden}>状態</span>
              </th>
            ) : null}
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const rowId = resolveRowId(row, index, getRowId)
            const variant = getRowVariant ? getRowVariant(row) : 'default'
            const context: TableCellContext = {
              rowId,
              onRowAction: onRowAction
                ? (action: string) => onRowAction(rowId, action)
                : undefined,
            }

            return (
              <tr
                key={rowId}
                className={variant === 'error' ? styles.errorRow : undefined}
              >
                {hasVariantColumn ? (
                  <td>
                    {variant === 'error' ? (
                      <span className={styles.errorLabel}>エラー</span>
                    ) : null}
                  </td>
                ) : null}
                {columns.map((column) => (
                  <td key={column.key}>
                    {column.render
                      ? column.render(row, context)
                      : formatCellValue(row[column.key])}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
