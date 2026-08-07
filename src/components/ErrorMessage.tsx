import styles from './ErrorMessage.module.css'

export interface ErrorMessageProps {
  message: string
  // フォーム項目からaria-describedbyで参照するための任意のid(components.mdのprops表には無いが、
  // アクセシブルな関連付けに必要なため追加)
  id?: string
}

export function ErrorMessage({ message, id }: ErrorMessageProps) {
  return (
    <p className={styles.errorMessage} id={id} role="alert">
      <svg
        className={styles.icon}
        viewBox="0 0 16 16"
        aria-hidden="true"
        focusable="false"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm.75 3.5a.75.75 0 0 0-1.5 0v4a.75.75 0 0 0 1.5 0v-4ZM8 11.75a.875.875 0 1 0 0-1.75.875.875 0 0 0 0 1.75Z"
        />
      </svg>
      <span>{message}</span>
    </p>
  )
}
