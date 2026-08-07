# 共通コンポーネント

[screens.md](./screens.md) の全画面を横断して、2画面以上で繰り返し登場するUIパターンを洗い出したもの。値やスタイルは[design-system.md](./design-system.md)のトークンを参照する。

`docs/design.md`(3章 `components/`)には既に`Button.tsx`・`ConfirmDialog.tsx`・`Banner.tsx`・`Table.tsx`・`ErrorMessage.tsx`の5つが例示されているが、これはあくまで代表例であり網羅ではない。本ドキュメントは screens.md 全体から洗い出した完全なリストであり、design.mdの`components/`ディレクトリはこの一覧に合わせて更新が必要(特にModal・Input・Select・DatePicker・Toggle・Tabs・Card・Badge・EmptyState・Spinner・FileInputはdesign.mdに未記載)。

状態は「default / hover / active / disabled / loading」を基準に記載するが、本ツールはlocalStorage中心の同期処理が大半のため、`loading`が実質的に発生しないコンポーネントは「該当なし」としている(screens.mdの状態バリエーション欄と同じ方針)。

---

## 一覧

| 名前 | 分類 | 主な使用画面 |
|---|---|---|
| [Button](#button) | アクション | 全画面 |
| [Input](#input) | フォーム | クラス管理、生徒名簿、時間割マスタ設定、設定画面 |
| [Textarea](#textarea) | フォーム | 授業記録、生徒別メモ一覧、所感生成・編集 |
| [Select](#select) | フォーム | 全体レイアウト(クラス切替)、時間割マスタ設定、週次時間割、生徒名簿、生徒別メモ一覧、設定画面 |
| [DatePicker](#datepicker) | フォーム | 時間割マスタ設定、週次時間割、授業記録、所感生成・編集 |
| [Toggle](#toggle) | フォーム | 授業記録、生徒別メモ一覧 |
| [Tabs](#tabs) | ナビゲーション/フォーム | 生徒名簿(インポート方式)、生徒別メモ一覧(表示順) |
| [Table](#table) | データ表示 | 時間割マスタ設定、週次時間割、クラス管理、生徒名簿、生徒別メモ一覧(デスクトップ) |
| [Card](#card) | データ表示 | 生徒別メモ一覧(タブレット) |
| [Badge](#badge) | データ表示 | 生徒名簿(仮名コード)、週次時間割(変更ありラベル)、生徒別メモ一覧(共有区分) |
| [Banner](#banner) | 通知 | 全体レイアウト(バックアップ促し・保存エラー)、授業記録・所感生成・エクスポート/インポート(注意文) |
| [ErrorMessage](#errormessage) | 通知 | クラス管理、生徒名簿、時間割マスタ設定、設定画面、所感生成・編集(フォームのインライン検証) |
| [Modal](#modal) | オーバーレイ | 週次時間割(マス編集) |
| [ConfirmDialog](#confirmdialog) | オーバーレイ | エクスポート/インポート、生徒名簿(削除確認)、クラス管理(削除確認) |
| [EmptyState](#emptystate) | データ表示 | クラス管理、生徒名簿、週次時間割、生徒別メモ一覧、所感生成・編集 |
| [Spinner](#spinner) | フィードバック | 所感生成・編集(AI生成中) |
| [FileInput](#fileinput) | フォーム | 生徒名簿(CSV)、エクスポート/インポート(JSON) |

---

## Button

### バリエーション

| バリエーション | 用途 |
|---|---|
| Primary | 各画面の主操作(保存、作成、生成、エクスポート等)。1画面に1つが原則 |
| Secondary | 副次的な操作(キャンセル、戻る、マスタに戻す等) |
| Danger | 削除など破壊的操作。`color-error`を使用 |
| Text | 補助的なリンク的操作(「詳細を見る」等)、装飾を最小限にする。授業記録画面の展開行から生徒別メモ一覧画面へ移動する導線もこのバリエーションを使う(2026-08-08 追加) |
| アイコンのみ(iconOnly) | 生徒名簿・生徒別メモ一覧の編集/削除操作、生徒名簿画面の各行から生徒別メモ一覧画面へ移動する導線など、テーブル内の省スペースな操作 |

サイズは`md`(標準)・`sm`(テーブル内操作用)の2段階。`radius-md`(`border-radius`)を使用。

**タップ領域(2026-08-08 追加)**: iconOnlyバリエーションは視覚上のアイコンが16px四方程度でも、クリック可能領域(パディング込みのヒットエリア)は最低44×44pxを確保する(design-principles.mdのアクセシビリティ方針)。アイコンの周囲に十分な`padding`を取るか、`min-width`/`min-height`を明示的に指定して満たすこと。`sm`サイズのテーブル内操作でも、この最低値を下回ってはならない。

### 状態

| 状態 | 説明 |
|---|---|
| default | 塗り/枠線の基本状態 |
| hover | 背景色をわずかに暗くする(装飾を増やさず明度のみ変化) |
| active(押下時) | hoverよりさらに暗く、押した感触を出す |
| disabled | `gray-300`ベースの低コントラスト表示 + `cursor: not-allowed`。色だけに頼らずクリック不可であることを示す |
| focus | `focus-ring`トークン(design-system.md)を適用。キーボード操作で必須 |
| loading | AI生成(所感生成・編集画面)のみで使用。ボタン内にスピナーを表示しラベルは維持、`disabled`と同時に適用して二重クリックを防ぐ |

Primary/Danger以外の色は`color-*`トークンで決まるため、`color-primary`が未定の間はPrimaryボタンの色も未定(design-system.mdの未定項目に依存)。

### 使用箇所

全画面の主操作・副操作・破壊的操作。

### 入力プロパティ

```
<Button>
  variant: "primary" | "secondary" | "danger" | "text"
  size?: "md" | "sm"
  iconOnly?: boolean
  disabled?: boolean
  loading?: boolean
  onClick(): void
```

---

## Input

一行のテキスト入力。パスワード相当のマスク表示(設定画面のAPIキー)にも使う。

### バリエーション

| バリエーション | 用途 |
|---|---|
| text | 通常の文字入力(クラス表示名、出席番号等) |
| number | 学年、目安の文字数など |
| password(マスク表示) | 設定画面のAPIキー入力 |

### 状態

default / hover(枠線がわずかに濃くなる) / focus(`focus-ring`) / error(枠線を`color-error`に、直下に[ErrorMessage](#errormessage)を表示) / disabled

loading状態は該当なし。

### 使用箇所

クラス管理画面(学年・表示名)、生徒名簿画面(生徒の個別編集)、時間割マスタ設定画面(起算日以外の補助項目があれば)、所感生成・編集画面(目安の文字数)、設定画面(APIキー)。

### 入力プロパティ

```
<Input>
  type: "text" | "number" | "password"
  value: string
  placeholder?: string
  error?: string
  disabled?: boolean
  onChange(value): void
```

---

## Textarea

複数行のテキスト入力。

### バリエーション

| バリエーション | 用途 |
|---|---|
| 標準 | メモ入力(授業記録画面)、メモ編集(生徒別メモ一覧) |
| 大(行数多め) | 所感の編集エリア(所感生成・編集画面)、プロンプト貼り付け欄 |

### 状態

default / hover / focus(`focus-ring`) / error / disabled。loadingは該当なし。

### 使用箇所

授業記録画面(生徒ごとのメモ)、生徒別メモ一覧画面(メモ編集)、所感生成・編集画面(プロンプト貼り付け欄・所感編集エリア)。

### 入力プロパティ

```
<Textarea>
  value: string
  rows?: number
  placeholder?: string
  disabled?: boolean
  onChange(value): void
```

---

## Select

ドロップダウンによる単一選択。

### バリエーション

| バリエーション | 用途 |
|---|---|
| 標準 | クラス切替、科目選択、AIプロバイダ選択 |
| セグメント風(タブに近い見た目) | 生徒別メモ一覧の並び替え(日付順/教科別)は[Tabs](#tabs)を使うため、Selectは主に選択肢が多い場面(生徒選択等)に限定 |

### 状態

default / hover / open(選択肢展開中) / focus(`focus-ring`) / disabled(選択肢が0件の場合。例:クラス0件時のクラス切替)

loadingは該当なし。

### 使用箇所

全体レイアウト(クラス切替)、時間割マスタ設定(科目選択、および一括モードの上部クラス選択・教科担任制モードのマスごとのクラス選択)、週次時間割(マス編集モーダルでの科目選択・クラス選択)、生徒名簿(画面内のクラス選択。ヘッダーのクラス切替と同期)、生徒別メモ一覧(画面内のクラス選択・生徒選択。クラス選択はヘッダーのクラス切替と同期)、所感生成・編集(生徒選択)、設定画面(AIプロバイダ選択)。

### 入力プロパティ

```
<Select>
  value: string
  options: { label: string; value: string }[]
  disabled?: boolean
  onChange(value): void
```

---

## DatePicker

単一の日付、または期間(開始日・終了日)の入力。

### バリエーション

| バリエーション | 用途 |
|---|---|
| 単一日付 | 時間割マスタ設定(起算日)、授業記録画面(日付選択) |
| 期間(開始日・終了日の組) | 所感生成・編集画面(生成対象期間) |

### 状態

default / hover / focus(`focus-ring`) / error(未入力・不正な範囲を[ErrorMessage](#errormessage)で表示、時間割マスタ設定のF3起算日エラーはこの状態) / disabled

loadingは該当なし。

### 使用箇所

時間割マスタ設定画面、週次時間割画面(週の直接指定)、授業記録画面、所感生成・編集画面。

### 入力プロパティ

```
<DatePicker>
  value: ISODate | null
  mode?: "single" | "range"
  error?: string
  disabled?: boolean
  onChange(value): void
```

---

## Toggle

2値のオン/オフ切り替え。

### バリエーション

| バリエーション | 用途 |
|---|---|
| 共有区分トグル | 「共有する」/「共有しない」(初期値: 共有する) |
| 入力モード切替トグル | 時間割マスタ設定画面の「一括モード」/「教科担任制モード」(初期値: 一括モード) |
| 特別支援学級等トグル | クラス管理画面で学年の代わりに固定値「特支」を使うかどうか(初期値: OFF)。ONにすると学年の数値入力欄が無効化される |

見た目上のオン/オフの区別は、色の違いだけでなくスイッチの位置(左右)とラベルテキストの併記で行う(design-principles.mdの「色だけで意味を伝えない」方針)。

### 状態

on / off / hover / focus(`focus-ring`) / disabled。loadingは該当なし。

### 使用箇所

授業記録画面(メモ入力時の共有区分)、生徒別メモ一覧画面(既存メモの共有区分変更)、時間割マスタ設定画面(入力モード切替)、クラス管理画面(特別支援学級等トグル)。

### 入力プロパティ

```
<Toggle>
  checked: boolean  // on/offの意味はバリエーションごとに異なる(共有区分トグルはtrue=共有する、入力モード切替トグルはtrue=教科担任制モード、特別支援学級等トグルはtrue=特支)
  labelOn: string
  labelOff: string
  disabled?: boolean
  onChange(checked): void
```

---

## Tabs

同一画面内での表示モード切り替え。

### バリエーション

| バリエーション | 用途 |
|---|---|
| 生徒名簿の入力方式切り替え | 「CSVアップロード」/「貼り付け」 |
| 生徒別メモ一覧の表示順切り替え | 「日付順」/「教科別」 |

### 状態

default(非選択) / selected(選択中) / hover / focus(`focus-ring`) / disabled(該当画面では基本使用しない)

loadingは該当なし。

### 使用箇所

生徒名簿画面、生徒別メモ一覧画面。

### 入力プロパティ

```
<Tabs>
  items: { label: string; value: string }[]
  value: string
  onChange(value): void
```

---

## Table

行・列形式のデータ表示。

### バリエーション

| バリエーション | 用途 |
|---|---|
| グリッド型(編集可能セル) | 時間割マスタ設定・週次時間割の曜日×時限グリッド |
| リスト型 | クラス一覧、生徒一覧、生徒別メモ一覧(デスクトップ幅) |

### 状態

| 状態 | 説明 |
|---|---|
| default | 通常のデータ表示 |
| hover(行) | 行末の操作(編集・削除)を目立たせるため、行ホバーで背景を`gray-50`に |
| 空 | データが0件の場合は[EmptyState](#emptystate)に委譲し、Table自体は表示しない |
| エラー行(生徒名簿のみ) | エラーとなった行を通常行と視覚的に区別する(色だけでなく「エラー」ラベルを併記) |
| disabled/loading | 該当なし(同期処理のため) |

### 使用箇所

時間割マスタ設定画面、週次時間割画面、クラス管理画面、生徒名簿画面、生徒別メモ一覧画面(デスクトップ幅)。

### 入力プロパティ

```
<Table>
  columns: { key: string; label: string }[]
  rows: Record<string, unknown>[]
  onRowAction?(rowId, action): void
```

---

## Card

情報のまとまりを枠と余白で区切る表示単位。[references.md](./references.md)でCraftから採用したレイアウトパターン。

### バリエーション

標準の1種類のみ(過度なバリエーションを作らず、design-principles.mdの原則3「迷わなさ」に沿う)。

### 状態

default(`shadow-none`、`gray-200`装飾ボーダー) / hover(クリック可能な場合のみ`shadow-sm`) / focus(クリック可能な場合、`focus-ring`)

disabled/loadingは該当なし。

### 使用箇所

生徒別メモ一覧画面(タブレット幅時、1メモ=1カード表示)。

### 入力プロパティ

```
<Card>
  clickable?: boolean
  onClick?(): void
```

---

## Badge

短いラベルを目立たせて表示する小さな要素。

### バリエーション

| バリエーション | 用途 |
|---|---|
| ニュートラル(グレー) | 仮名コード表示(生徒名簿画面)、週次時間割の各マスのクラス表示(教科担任制でマスごとにクラスが異なりうるため)、クラス管理画面の学年欄「特支」表示(2026-08-08 追加)、授業記録画面の生徒行「入力済み」表示(2026-08-08 追加、折りたたみ状態でもその時限に既存メモがあることを示す) |
| 情報(`color-info`背景薄+`gray-800`文字) | 週次時間割の「変更あり」ラベル |
| 状態色(共有区分) | 「共有する」/「共有しない」のラベル(生徒別メモ一覧・授業記録)。色だけに頼らずテキストで区別する |

### 状態

defaultのみ(インタラクティブではないため hover/active/disabled/loading は該当なし)。

### 使用箇所

生徒名簿画面、週次時間割画面、生徒別メモ一覧画面、授業記録画面、クラス管理画面。

### 入力プロパティ

```
<Badge>
  variant: "neutral" | "info" | "success" | "warning"
  label: string
```

---

## Banner

画面幅いっぱいの通知。グローバル(全画面共通)と画面内(特定画面のみ)の両方で使う。

### バリエーション

| バリエーション | 用途 | 表示範囲 |
|---|---|---|
| info/dismissible | バックアップ促し(F12) | グローバル |
| error/persistent | 保存容量超過(F13) | グローバル |
| warning/persistent | 「本文の氏名等はAIへ送信されます」等の注意文(F5、F11) | 画面内 |
| warning/dismissible | 仮名コード未検出の警告(F8) | 画面内 |
| info/persistent | データ消失対策の警告文(設定画面、エクスポート/インポート画面) | 画面内 |

### 状態

表示 / 非表示(dismissibleな場合、閉じるボタンで非表示。persistentな場合は閉じるボタン自体を持たない)。hover/active/disabled/loadingは該当なし(閉じるボタン自体は[Button](#button)のiconOnlyを再利用)。

### 使用箇所

全体レイアウト(F12・F13)、授業記録画面、所感生成・編集画面、設定画面、エクスポート/インポート画面。

### 入力プロパティ

```
<Banner>
  variant: "info" | "warning" | "error"
  dismissible?: boolean
  onDismiss?(): void
```

---

## ErrorMessage

フォーム項目に紐づくインラインの検証エラー表示。

### バリエーション

なし(常に`color-error`のテキスト+小さいアイコン)。

### 状態

表示 / 非表示のみ。

### 使用箇所

クラス管理画面(学年・表示名未入力)、時間割マスタ設定画面(起算日未入力)、生徒名簿画面(CSV行エラーの個別表示)、設定画面(APIキー未入力)、所感生成・編集画面(貼り付け内容のバリデーション)。

### 入力プロパティ

```
<ErrorMessage>
  message: string
```

---

## Modal

画面内の一部操作を、背景を暗くして前面に表示する汎用オーバーレイ。[ConfirmDialog](#confirmdialog)はModalの一種(プリセット)。

design.mdの現行の`components/`一覧にはModal単体が存在しない(`ConfirmDialog.tsx`のみ)。週次時間割のマス編集のように確認/キャンセルだけでは表現できない自由な内容(科目選択フォーム等)を表示する箇所があるため、汎用Modalの新設を推奨する。

### バリエーション

サイズ: `sm`(確認ダイアログ相当)/ `md`(フォームを含む編集用)

### 状態

open / closing(閉じるアニメーション、design-principles.mdの方針上、最小限の遷移に留める) / 該当なし(hover/active/disabled/loadingはModal自体には適用されず、内部のButton等に委ねる)

### 使用箇所

週次時間割画面(マス編集)。

### 入力プロパティ

```
<Modal>
  open: boolean
  size?: "sm" | "md"
  title: string
  onClose(): void
  children: ReactNode
```

---

## ConfirmDialog

破壊的操作・確認が必要な操作の前に表示する、Modalのプリセット。design.mdで既に定義済み。

### バリエーション

なし(メッセージ内容のみ画面ごとに異なる)。

### 状態

open / closed。

### 使用箇所

エクスポート/インポート画面(F10のインポート確認)、生徒名簿画面(生徒削除確認)、クラス管理画面(クラス削除確認、生徒が0人の場合のみ。2026-08-07 追加)。

### 入力プロパティ

```
<ConfirmDialog>
  message: string
  onConfirm(): void
  onCancel(): void
```

(design.md 3章の定義と同一)

---

## EmptyState

一覧・グリッドにデータが1件もないときの表示。

### バリエーション

内容(見出し・説明文・導線ボタン)は画面ごとに異なるが、レイアウト構造(アイコンまたは簡潔な図 + 見出し + 説明文 + 任意でアクションボタン)は共通化する。

### 状態

表示のみ(hover/active/disabled/loadingは該当なし。内部のアクションボタンは[Button](#button)を再利用)。

### 使用箇所

クラス管理画面(クラス0件)、生徒名簿画面(生徒0件)、週次時間割画面(時間割マスタ未設定)、授業記録画面(該当授業なし・生徒0件)、生徒別メモ一覧画面(メモ0件)、所感生成・編集画面(対象期間に共有メモが0件)。

### 入力プロパティ

```
<EmptyState>
  title: string
  description?: string
  action?: { label: string; onClick(): void }
```

---

## Spinner

処理中を示す最小限のフィードバック。design-principles.mdの「不要なアニメーション・演出を入れない」方針に沿い、装飾的なローディング画面は作らず、対象のボタン内に小さく表示する用途に限定する。

### バリエーション

サイズ`sm`のみ(Button内に収まるサイズ)。

### 状態

該当なし(Spinner自体が「loading」を表す表示のため、他の状態を持たない)。

### 使用箇所

所感生成・編集画面(AI直接生成の実行中、[Button](#button)のloading状態内で使用)。

### 入力プロパティ

```
<Spinner>
  size?: "sm"
```

---

## FileInput

ファイル選択(アップロード)。

### バリエーション

| バリエーション | 用途 |
|---|---|
| CSV | 生徒名簿インポート |
| JSON | データインポート(バックアップ復元) |

### 状態

default / hover / dragover(ドラッグ&ドロップに対応する場合) / error(不正な形式・サイズ超過を[ErrorMessage](#errormessage)で表示) / disabled

loadingは該当なし(ファイル選択自体は同期処理。インポート実行後の検証結果は各画面のエラー表示に委ねる)。

### 使用箇所

生徒名簿画面、エクスポート/インポート画面。

### 入力プロパティ

```
<FileInput>
  accept: string  // ".csv" | ".json"
  error?: string
  disabled?: boolean
  onSelect(file: File): void
```

---

## ドメイン固有の複合コンポーネント(参考)

上記の汎用コンポーネントを組み合わせた、特定の機能要件専用のコンポーネント。既に`docs/design.md`(3章・5章)でprops定義済みのため、本ドキュメントでは重複定義せず一覧のみ示す。詳細はdesign.md参照。

| コンポーネント | 対応 | 内部で使う汎用コンポーネント |
|---|---|---|
| `<WeeklyTimetableGrid>` | F4 | Table、Modal、Badge |
| `<TimetableMasterGrid>` | F3 | Table、Select、Toggle(入力モード切替)、ConfirmDialog(一括モード保存時の上書き確認) |
| `<MemoInput>` | F5 | Textarea、Toggle、Banner、Badge(折りたたみ時の「入力済み」表示) |
| `<StudentMemoList>` | F6 | Table、Card、Tabs、Badge |
| `<CommentGenerationPanel>` | F7、F8 | Select、DatePicker、Input、Button、Spinner、Banner |
| `<ReminderBanner>` | F12 | Banner |
