# CLAUDE.md

このファイルは、このリポジトリで作業するすべての人(Claude Code含む)向けのガイドです。詳細な仕様は各ドキュメントを参照してください。**このファイルと実際のドキュメント・コードが食い違う場合は、`docs/`配下の該当ドキュメントを正としてください。**

## プロジェクト概要

学校の教員(小中学校中心)向けに、週間時間割の管理・授業ごとの生徒メモ記録・学期末のAI所感自動生成をワンストップで提供するWebツール。サーバーやログイン機能を持たず、すべてのデータはブラウザのlocalStorageのみに保存するクライアントサイド完結のSPA。

詳細は [`docs/requirements.md`](./docs/requirements.md)(要件定義)を参照。

**現在の状態**: 設計フェーズ(`docs/`配下のドキュメントのみ)。`src/`はまだ存在せず、実装は未着手。

## 技術スタック

[`docs/design.md`](./docs/design.md) 2章で選定済み。理由・却下した代替案も含めて必ずそちらを参照すること。

| 領域 | 採用技術 |
|---|---|
| 言語 | TypeScript |
| UIフレームワーク | React |
| ビルドツール | Vite |
| 画面切り替え | React内部state(`useState`)。URLルーティングは使わない |
| 状態管理 | React Context + `useReducer`(単一の`AppState`ツリー) |
| データ永続化 | `localStorage`(単一JSONキー`kyoshitsu-note:v1`、保存は500msデバウンス) |
| CSVパース | papaparse |
| 日付・週計算 | date-fns |
| JSONスキーマ検証 | 自前の検証関数(`domain/validators.ts`)。Zodは意図的に不採用 |
| AIプロバイダ連携 | providerごとの素の`fetch`ラッパー(自前実装)。公式SDKは意図的に不採用 |
| テスト | Vitest(現状`domain/`の単体テストのみ。段階的導入方針、7章参照) |
| Lint/フォーマッタ | **未定**(design.md 2章で意図的に先送り。導入時はこのファイルを更新すること) |

## ディレクトリ構成のルール

完全な構成は [`docs/design.md`](./docs/design.md) 3章を参照。ここでは実装時に守るべきルールのみ記す。

- `features/`(画面)は各サブフォルダにF番号(機能要件番号)をコメントで対応付ける。**新しい画面を追加する前に必ず [`docs/design/screens.md`](./docs/design/screens.md) に画面定義があるか確認する**
- `domain/`(業務ロジック)は画面から独立した純粋関数のみを置く。UIやReactに依存するコードを持ち込まない
- **`features/`(画面)は`domain/`を直接呼び出してはいけない。必ず`state/`のaction経由で呼び出す**(design.md 1章)
- `components/`は汎用UI(ドメイン非依存)専用。特定の機能要件(F番号)に依存するロジックを持ち込まない。コンポーネント一覧は [`docs/design/components.md`](./docs/design/components.md) を正とする
- `storage/`はlocalStorageの読み書きのみを担当し、ビジネスロジックを持ち込まない
- `ai/`はAIプロバイダごとのHTTPクライアントのみ。プロンプト生成ロジック(`domain/promptBuilder.ts`)を持ち込まない
- `errors/`のエラー型・メッセージ・サニタイズ関数は一元管理する。画面ごとに独自のエラー文言を作らない

## コーディング規約

[`docs/design.md`](./docs/design.md) 6章(エラーハンドリング方針)・4章(データモデル)を前提とする。

- **例外処理の境界**: `domain/`配下の純粋関数は例外を投げない。例外を投げてよいのは`storage/`・`ai/`のI/O境界のみ。`state/reducer.ts`でI/O層のPromiseを`try/catch`し`AppError`に変換する。UI層(`features/`)で個別に`try/catch`を書かず、共通の`<ErrorMessage>`または`<ConfirmDialog>`で表示する(design.md 6.5節)
- **APIキー・機微情報の露出防止**: 生のfetchエラー・レスポンスボディ・リクエストURLをそのままログ出力・画面表示・`Error.message`に含めない。必ず`errors/sanitize.ts`の`sanitizeErrorMessage()`を経由させる(design.md 6.4節)
- **XSS対策**: `dangerouslySetInnerHTML`は使用しない。メモ本文・CSVインポートした氏名・AI生成した所感文もReactのデフォルトエスケープに委ねる(design.md 6.4節)
- **状態更新**: `AppState`は単一オブジェクトとして扱い、部分更新やlocalStorageへの直接書き込みをreducer外から行わない。保存は`storage/debounce.ts`経由(500ms)。F10のインポートなど即座に確定させたい操作のみデバウンスをバイパスする
- **F3(時間割マスタ)の不変条件**: 曜日・時限の割当と起算日は同時に保存する。起算日が未入力の場合はaction全体を無視し、部分的な保存を許さない構造にする(design.md 6.3節)
- 型定義は`types/entities.ts`・`types/appState.ts`を単一の情報源とし、画面側で独自にエンティティ型を再定義しない

## よく使うコマンド

`src/`未着手のため、以下は[`docs/design.md`](./docs/design.md) 2章・7.4節の技術選定に基づく想定コマンド。`package.json`作成時に実際のスクリプト名でこの節を更新すること。

| 用途 | コマンド | 備考 |
|---|---|---|
| install | `npm install` | |
| dev | `npm run dev` | Viteの開発サーバー(標準構成を想定) |
| test | `npx vitest run` | 現状`domain/`の単体テストのみ(7.1節フェーズ1) |
| type-check | `npx tsc -b` | CI相当(design.md 7.4節)。ルートの`tsconfig.json`はproject references構成(`files: []`)のため、`-b`(ビルドモード)なしの素の`tsc --noEmit`は対象ファイル0件で常に成功してしまい型チェックが機能しない。各参照先(`tsconfig.app.json`/`tsconfig.node.json`)は`noEmit: true`のため、`-b`実行時も実ファイルは出力されない |
| lint | **未定** | design.mdで意図的に先送り。導入したらコマンドをここに追記する |
| build | `npm run build` | Viteの本番ビルド(標準構成を想定) |

## 命名規則

- **Reactコンポーネントのファイル・エクスポート名**: PascalCase。画面コンポーネントは`〜Page.tsx`(例: `ClassManagementPage.tsx`)、汎用コンポーネントは役割名そのまま(例: `Button.tsx`)。命名の正は [`docs/design/components.md`](./docs/design/components.md) の一覧
- **`domain/`・`storage/`・`state/`配下のファイル**: camelCaseの名詞または動詞(例: `pseudonym.ts`, `week.ts`, `csvImport.ts`)
- **型・インターフェース**: PascalCase(例: `ClassGroup`, `Student`, `AppState`)。フィールド名はcamelCase(例: `classGroupId`, `attendanceNumber`)で `types/entities.ts` の定義に従う
- **機能要件番号(F番号)**: `features/`配下のファイルや関連コードコメントに、対応するF番号(`docs/requirements.md`)をコメントで明記する(例: `// F5`)
- **デザイントークン名**: kebab-caseで [`docs/design/design-system.md`](./docs/design/design-system.md) の命名に従う(例: `color-primary`, `gray-500`, `text-base`, `space-4`, `radius-md`, `shadow-sm`, `focus-ring-color`, `breakpoint-tablet`)。トークン名を画面側で独自に増やさない

## デザイン関連の参照先

すべて `docs/design/` 配下。上から順に参照するとよい(方針→トークン→画面→フロー→部品の順)。

| ファイル | 内容 |
|---|---|
| [`docs/design/design-principles.md`](./docs/design/design-principles.md) | デザイン原則、トーン&ボイス、やらないこと、アクセシビリティ方針 |
| [`docs/design/references.md`](./docs/design/references.md) | 参考サイト(Notion/Craft)と、何を参考にする/しないか |
| [`docs/design/design-system.md`](./docs/design/design-system.md) | カラーパレット・タイポグラフィ・スペーシング等のデザイントークン定義(**実装時の最優先参照先**) |
| [`docs/design/screens.md`](./docs/design/screens.md) | 画面ごとの目的・構成要素・状態・レスポンシブ挙動 |
| [`docs/design/user-flow.md`](./docs/design/user-flow.md) | 主要シナリオごとの画面遷移(Mermaid) |
| [`docs/design/components.md`](./docs/design/components.md) | 共通コンポーネントの一覧・バリエーション・状態・props |

## UI/UX Pro Maxの使い方

UI/UX関連の提案・生成(UI/UX Pro Max等のAI支援を使う場合を含む)では、以下の優先順位を必ず守ること。

1. **最優先は [`docs/design/design-system.md`](./docs/design/design-system.md)。** 色・フォントサイズ・spacing・角丸・シャドウ・ブレークポイントは、必ずここに定義されたトークンから選ぶ。ここにない値をその場で新しく作らない
2. **トークンが「未定」の項目**(例: Primary/Secondary/Accentカラー、`breakpoint-wide`の最大幅)は、**仮の値をコードに埋め込まない**。design-system.mdを更新して確定させてから使う
3. 画面のレイアウト・状態(空/ローディング/エラー/正常)・レスポンシブ挙動は [`docs/design/screens.md`](./docs/design/screens.md) に従う。screens.mdにない新しい画面パターンを提案する場合は、先にscreens.mdへの追記を提案する
4. UIパーツを作る際は、まず [`docs/design/components.md`](./docs/design/components.md) の一覧に既存の該当コンポーネントがないか確認する。似て非なる新規コンポーネントを作らず、既存コンポーネントのバリエーション追加で対応できないか先に検討する
5. 個別の色・文言・演出に迷ったら [`docs/design/design-principles.md`](./docs/design/design-principles.md) の原則(装飾よりタイポグラフィ、迷わなさ優先など)とアクセシビリティ方針(コントラストAA、色だけに依存しない等)に立ち返って判断する

## やってはいけないこと

- **`docs/requirements.md`の「スコープ外」に挙げられた機能を実装しない**(サーバー保存・ログイン機能、生徒・保護者向け機能、外部の通知表/成績システムとの自動連携、スマートフォン向けUI最適化、複数教員間のデータ共有・同時編集、音声/画像メモ、APIキー無し教員へのツール内完全自動AI生成、AI所感の自動正確性チェック、進級・転入出処理、メモ本文からの氏名自動検出・自動マスキング)
- `features/`(画面)から`domain/`を直接呼び出さない。必ず`state/`のactionを経由する
- `dangerouslySetInnerHTML`を使わない
- 生のエラーメッセージ・URL・レスポンスボディをそのまま画面表示・ログ出力・throwしない。`sanitizeErrorMessage()`を必ず経由する
- Zod・AI公式SDKなど、design.mdで理由付きで意図的に不採用と判断した依存を、再検証なしに追加しない(2章の「代替案と却下理由」を確認してから提案する)
- デザイントークン(色・フォント・spacing等)を`docs/design/design-system.md`の外で独自に決め打ちしない
- 新しい共通コンポーネントを`docs/design/components.md`の更新なしに追加しない
- APIキーをコード・ログ・テストコードにハードコードしない。エクスポートデータ(JSON)にもAPIキーを含めない(`docs/data-model.md`・design.md 4.3節)
- `AppState`の部分更新や、reducerを経由しないlocalStorageへの直接書き込みをしない
