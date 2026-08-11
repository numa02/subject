# きょうしつノート

学校の教員(小中学校中心)向けに、週間時間割の管理・授業ごとの生徒メモ記録・学期末のAI所感自動生成をワンストップで提供するWebツールです。

サーバーやログイン機能を持たず、すべてのデータはブラウザの`localStorage`のみに保存するクライアントサイド完結のSPA(Single Page Application)です。

詳しい要件・仕様は以下を参照してください。

- [`docs/requirements.md`](./docs/requirements.md) — 要件定義
- [`docs/design.md`](./docs/design.md) — 技術設計(技術選定・ディレクトリ構成・エラーハンドリング方針など)
- [`docs/design/`](./docs/design) — 画面設計・デザインシステム・ユーザーフロー
- [`CLAUDE.md`](./CLAUDE.md) — このリポジトリで作業する際の開発ガイド(コーディング規約・ディレクトリ構成のルールなど)。実装作業を行う場合は必ず一読してください

## 技術スタック

| 領域 | 採用技術 |
|---|---|
| 言語 | TypeScript |
| UIフレームワーク | React |
| ビルドツール | Vite |
| 状態管理 | React Context + `useReducer` |
| データ永続化 | `localStorage`(単一JSONキー、保存は500msデバウンス) |
| CSVパース | papaparse |
| 日付・週計算 | date-fns |
| テスト | Vitest |

技術選定の理由・却下した代替案は [`docs/design.md`](./docs/design.md) 2章を参照してください。

## セットアップ

Node.js 22系を推奨します。

```bash
npm install
```

## よく使うコマンド

| 用途 | コマンド | 備考 |
|---|---|---|
| 開発サーバー起動 | `npm run dev` | Viteの開発サーバー(デフォルト http://localhost:5173 ) |
| 型チェック | `npm run type-check` | `tsc -b`のエイリアス。project references構成のため、素の`tsc --noEmit`ではなく`-b`(ビルドモード)を使う |
| テスト | `npm run test` | `vitest run`のエイリアス。現状`domain/`・`state/`の単体テストが中心 |
| ビルド | `npm run build` | `tsc -b && vite build`のエイリアス。本番ビルド成果物を`dist/`に出力する |
| ビルド成果物のプレビュー | `npm run preview` | `dist/`をローカルの静的サーバーで配信し、本番ビルドの動作を確認する |

lint(ESLint/Prettier等)は現時点では未導入です。理由は [`docs/design.md`](./docs/design.md) 2章、導入予定は `docs/tasks.md` のT-099を参照してください。

## ビルドとデプロイ

```bash
npm run build
npm run preview
```

`npm run build`は`tsc -b`で型チェックを行ったうえで`vite build`を実行し、`dist/`に静的ファイル一式を出力します。`dist/`はサーバーサイドの処理を必要としない完全な静的ファイル群のため、Webサーバーで配信できる場所であればどこにでもデプロイできます(Netlify、Vercel、Cloudflare Pages、GitHub Pages、S3等)。ホスティング先は本リポジトリでは未確定のため、[`docs/requirements.md`](./docs/requirements.md) の未決事項を参照してください。

`npm run preview`はViteが提供するローカル静的サーバーで、本番ビルド成果物(`dist/`)をそのまま配信して動作確認するためのコマンドです。開発サーバー(`npm run dev`)とは異なるビルド成果物を確認できるため、デプロイ前の最終確認に使います。

## CI

`.github/workflows/ci.yml`により、push・pull request時に以下を自動実行します。

- `npm run type-check`(`tsc -b`)
- `npm run test`(`vitest run`)

## ディレクトリ構成

主要なディレクトリの役割は [`docs/design.md`](./docs/design.md) 3章、実装時に守るべきルールは [`CLAUDE.md`](./CLAUDE.md) の「ディレクトリ構成のルール」を参照してください。
