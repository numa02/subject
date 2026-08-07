import { Button } from './Button'
import { Modal } from './Modal'
import styles from './ConfirmDialog.module.css'

export interface ConfirmDialogProps {
  open: boolean
  message: string
  onConfirm: () => void
  onCancel: () => void
  // components.mdのprops表には無いが、Modalのtitleを埋めるため・画面ごとの文言差を
  // 吸収するために任意で上書きできるようにした(未指定時は汎用的な既定値を使う)
  title?: string
  confirmLabel?: string
  cancelLabel?: string
  // 削除確認等、破壊的操作の場合にtrueにすると確認ボタンがdanger variantになる
  danger?: boolean
}

export function ConfirmDialog({
  open,
  message,
  onConfirm,
  onCancel,
  title = '確認',
  confirmLabel = '実行',
  cancelLabel = 'キャンセル',
  danger = false,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} size="sm" title={title} onClose={onCancel}>
      <p className={styles.message}>{message}</p>
      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
