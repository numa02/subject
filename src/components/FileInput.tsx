import { useId } from 'react'
import type { ChangeEvent } from 'react'
import { ErrorMessage } from './ErrorMessage'
import styles from './FileInput.module.css'

export interface FileInputProps {
  accept: string
  error?: string
  disabled?: boolean
  onSelect: (file: File) => void
  id?: string
}

// ネイティブのinput[type=file]をドロップゾーン全体に重ねて配置しているため、
// ドラッグ&ドロップは追加のJSなしでブラウザ標準動作としてそのまま機能する
// (dragover時の見た目のハイライトのみ、components.md上「対応する場合」の任意要件のため今回は省略)
export function FileInput({
  accept,
  error,
  disabled = false,
  onSelect,
  id,
}: FileInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = error ? `${generatedId}-error` : undefined

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      onSelect(file)
    }
    // 同じファイルを連続で選び直せるよう入力値をリセットする
    event.target.value = ''
  }

  return (
    <div className={styles.wrapper}>
      <div
        className={[
          styles.dropzone,
          error ? styles.error : null,
          disabled ? styles.disabled : null,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span className={styles.instruction}>ファイルを選択</span>
        <input
          id={inputId}
          type="file"
          accept={accept}
          disabled={disabled}
          onChange={handleChange}
          className={styles.nativeInput}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
        />
      </div>
      {error ? <ErrorMessage message={error} id={errorId} /> : null}
    </div>
  )
}
