/**
 * ブレークポイント定数(docs/design/design-system.md「ブレークポイント」節)
 *
 * CSSカスタムプロパティは `@media` の条件式内で参照できないため、
 * TypeScript定数として実装する。CSS側で同じ境界値を使う場合は、
 * このファイルの値を直書きしつつ、コメントで参照元(このファイル)を示すこと。
 *
 * `breakpoint-wide` の上限(max-width)は design-system.md 上で未定のため定義しない。
 */
export const BREAKPOINT_TABLET = 768
export const BREAKPOINT_DESKTOP = 1024
export const BREAKPOINT_WIDE = 1440
