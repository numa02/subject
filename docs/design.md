# 技術設計書:週間時間割・生徒メモ・所感自動生成ツール

本書は `docs/requirements.md`(要件定義)と `docs/data-model.md`(ER図・データモデル方針)を前提に、実装のための技術設計をまとめたものである。配布・ホスティング先は要件上未確定(`docs/requirements.md` 未決事項)のため、本設計は特定のホスティング環境に依存しない、静的ビルド成果物として配布可能な構成を前提とする。

**開発・運用体制の前提**: 個人開発・軽量設計を前提とする。継続的なOSSメンテナンス体制や長期にわたる後方互換性維持は約束しない。この前提は、スキーマバージョニング(4.4節)・テスト方針(7章)・CI(7.4節)の設計判断に直接影響する。

## 1. アーキテクチャ概要

サーバーを持たないクライアントサイド完結のSPA(Single Page Application)とする。教員のブラウザ内で「表示・入力→状態更新→localStorage永続化」の単方向データフローが完結し、外部との通信はAIプロバイダへの所感生成リクエストのみに限定される。画面切り替えはURLルーティングを介さず、Reactの内部stateで行う(2章参照)。

```mermaid
flowchart TB
    subgraph Browser["教員のブラウザ(唯一の実行環境)"]
        UI["画面(React コンポーネント)<br/>現在の画面はReact内部stateで管理"]
        State["アプリ状態<br/>AppStateContext(useReducer)"]
        Domain["ドメインロジック<br/>仮名コード生成/週計算/時間割解決/プロンプト生成/年度末判定"]
        Storage["永続化層<br/>localStorageRepository(保存はデバウンス)"]
        LS[("localStorage<br/>単一JSONキー")]
        FileIO["ファイルI/O<br/>CSVインポート/JSONエクスポート・インポート(上限20MB)"]
    end
    AIProvider["AIプロバイダ<br/>OpenAI / Anthropic / Google Gemini<br/>(CSPのconnect-srcで許可した3ドメインのみ)"]
    ExternalChat["外部AIチャット<br/>(コピペ運用、教員が手動で操作)"]

    UI -->|操作| State
    State -->|状態参照| Domain
    Domain -->|計算結果| State
    State -->|変更を500msデバウンスして保存| Storage
    Storage <--> LS
    UI -->|ファイル読み込み/書き出し| FileIO
    FileIO -->|インポート結果を反映| State
    UI -->|直接呼び出し(F7)。エラーはサニタイズ後に表示| AIProvider
    AIProvider -->|所感文| UI
    UI -.->|プロンプトをコピー(F8)| ExternalChat
    ExternalChat -.->|所感文を貼り付け| UI
```

**設計方針の要点**

- 状態は単一の `AppState` オブジェクトとしてメモリ上に保持し、変更をデバウンスしてからlocalStorageへ書き戻す(部分更新はしない。詳細は5.1節)。
- 画面(`features/`)はドメインロジック(`domain/`)を直接呼び出さず、必ず状態管理層(`state/`)のactionを経由する。
- AIプロバイダ呼び出しとファイルI/Oが唯一の「ブラウザ標準API以外の外部境界」であり、エラーハンドリング方針(6章)とセキュリティ方針(6.4節)で重点的に扱う。
- **年度末の運用**: 本ツールは複数年度にわたるデータ蓄積を前提としない。教員は年度末(3月)にエクスポートしてローカルデータを削除する運用とし、ツール側はこの操作を促すリマインダーを表示する(4.5節「年度末クリーンアップ」)。これにより、長期間の後方互換性維持やスキーマ移行基盤を事前に作り込む必要性を下げている(4.4節)。
- **日次バックアップリマインダーの判定タイミング**: F12のバナー表示判定(本日エクスポート済みか)は、アプリ起動時と画面切り替え時にのみ行う。バックグラウンドタブで日付をまたいだ場合をリアルタイムに検知するポーリングや`visibilitychange`監視は実装しない(個人開発の軽量設計方針、冒頭)。

## 2. 技術スタック

| 領域 | 採用技術 | 選定理由 | 代替案と却下理由 |
|---|---|---|---|
| 言語 | TypeScript | エンティティ数が多く(9種)、一意制約・スナップショット仕様・NULL許容フィールドなど型で表現すべき制約が多い。コンパイル時検証でこれらの取り違えを防ぐ | JavaScriptのみ:実行時まで考慮漏れを検出できず却下 |
| UIフレームワーク | React | 13系統の画面で、生徒行・メモ入力欄・時間割マスなど同型のUIを繰り返し使うため、コンポーネント分割の恩恵が大きい | Vue/Svelte:明確な優位性がなく却下。Vanilla JS:状態と画面の同期コストが見合わない |
| ビルドツール | Vite | 静的ファイルのみを出力すればよく、設定が軽量 | Next.js:サーバー前提機能を持ち過剰。CRA:メンテナンス終了のため不採用 |
| 画面切り替え | React内部state(`useState`で現在の画面キーを保持) | 要件(F1〜F13)にURLでの深いリンク・ブラウザの戻る/進むへの要求が一件もない。個人利用ツールでルーティング用の依存を増やす理由がない | React Router:当初採用していたが、要件上の必要性を再検証した結果、依存を増やすだけの過剰な選択と判断し撤回した。将来、特定の生徒・週へのブックマーク要求が生じた場合に再検討する |
| 状態管理 | React Context + `useReducer` | 状態はほぼ単一の`AppState`ツリーのみ | Redux Toolkit/Zustand:機能過多につき却下 |
| データ永続化 | `localStorage`(単一JSONキー、保存は500msデバウンス) | 要件で明示的に指定されている(F13の容量上限エラー要件はlocalStorage前提)。デバウンスにより、メモ入力中の1文字ごとの同期書き込みによるタイピング遅延を回避する(3.1節) | IndexedDB:要件がlocalStorageを前提に書かれており今回は不採用(4.6節に移行時の影響を記載) |
| CSVパース | papaparse | 引用符・カンマ混在などのエッジケースを自前実装より安全に処理できる | 自前パーサー:実装・保守コストが高く却下 |
| 日付・週計算 | date-fns | 起算日から週番号・週の月曜日を計算する処理(F3・F4)でタイムゾーン・DST起因の誤差を避けたい。ツリーシェイク可能 | 自前のDate計算:週の起点計算は過去のレビューで矛盾の温床になった経緯があり、確立されたライブラリに委ねる |
| JSONスキーマ検証 | 自前の検証関数(`domain/validators.ts`) | インポートJSONの検証対象は`AppState`という固定された小さなスキーマのみ。この用途のためだけにランタイム依存(Zod)を追加することは、APIキーを保持するアプリの供給網リスクを不必要に増やすと判断した | Zod:型安全性・開発体験は優れるが、依存追加によるサプライチェーンリスク(6.4節)をこのアプリでは重視し不採用。将来スキーマが複雑化した場合に再検討する |
| AIプロバイダ連携 | providerごとの素の`fetch`ラッパー(自前実装) | 公式SDKはNode.js実行を主眼に設計されており、ブラウザ利用には`dangerouslyAllowBrowser`フラグが必要な上バンドルサイズが大きい。エンドポイントは3社ともJSON POSTで叩けるため素のfetchで十分 | 公式SDK採用:バンドルサイズと依存増加に見合うメリットがなく却下 |
| テスト | Vitest(`domain/`の単体テストのみ、当面) | 仕様未確定の項目(要件の未決事項)が複数残る現段階では、最も安定している業務ロジック(`domain/`の純粋関数)のみを先にテストし、UI・E2Eテストは仕様確定後に段階的に追加する(7章) | Vitest+RTL+Playwrightの3層を最初から確定:当初この構成だったが、仕様変更のたびにテストを書き直すコストを避けるため、段階的導入に変更した |
| パフォーマンス予算/a11y/lintツール | 現段階では設計対象外(意図的な先送り) | 個人開発・軽量設計の前提(冒頭参照)のもと、現時点では優先度が低いと判断した。見送りであって検討漏れではないことを明記する | — |

## 3. ディレクトリ構成

```
src/
  main.tsx                     # エントリポイント
  App.tsx                      # レイアウト全体。現在の画面と画面遷移パラメータをuseStateで保持し、features/配下を切り替え表示する

  types/
    entities.ts                 # ClassGroup / Student / Subject / TimetableMasterSlot /
                                 # WeeklyTimetableOverride / Memo / Comment / Settings /
                                 # TimetableSettings / BackupState
    appState.ts                  # AppState(永続化ルート)、ExportedData(エクスポート用の絞り込み型)
    screen.ts                     # ScreenId/ScreenParams(3.1節)。状態自体はApp.tsxが保持し、
                                    # features/layout/がApp.tsxへ逆依存せずに参照できるよう型のみここに置く

  storage/
    localStorageRepository.ts   # load()/save()。容量超過等のエラーを型で返す。save()はデバウンスして呼ばれる(6章)
    debounce.ts                  # 汎用デバウンスユーティリティ(500ms)
    schema.ts                    # ストレージキー名、schemaVersion(v1固定。4.4節参照)

  state/
    AppStateContext.tsx          # Context + useReducerのProvider
    actions.ts                    # action creator群(CRUD相当)
    reducer.ts                     # 純粋関数のreducer本体。共有区分デフォルト値、F3の起算日アトミック検証などの不変条件を実装
    selectors.ts                    # 派生データ取得(週の実効時間割、生徒別メモ一覧の並び替え等)

  domain/                        # 画面から独立した業務ロジック(単体テストの主対象)
    pseudonym.ts                  # 仮名コードの生成・逆引き
    week.ts                        # 起算日からの週番号・週の月曜日計算
    timetable.ts                    # (週, 曜日, 時限) → 実効科目・クラスの解決(科目はoverride優先、クラスはマスタ固定)
    csvImport.ts                     # 生徒名簿CSV/貼り付けのパースとエラー行判定
    promptBuilder.ts                  # メモ→AIプロンプト文字列の生成(仮名化込み)
    validators.ts                      # インポートJSONの自前検証関数(Zod不使用、2章参照)。ファイルサイズ上限(20MB)のチェックも含む
    backupReminder.ts                    # 日次バックアップバナーの表示要否判定(F12)
    yearEndCleanup.ts                     # 年度末クリーンアップの要否判定(4.5節)

  styles/                        # デザイントークン(docs/design/design-system.md準拠)
    tokens.css                    # 各トークンファイルを@importで集約するエントリ。main.tsxから読み込む
    colors.css                     # グレースケール・状態色
    typography.css                  # フォントファミリー・サイズ・行間・ウェイト
    spacing.css                      # スペーシング・ボーダー半径・シャドウ
    focus.css                         # フォーカスリング + :focus-visible のグローバルルール
    breakpoints.ts                     # ブレークポイント定数。CSSカスタムプロパティは@mediaの条件式内で
                                         # 参照できないためTypeScript定数として実装する

  ai/
    types.ts                     # AiClient共通インターフェース
    openaiClient.ts
    anthropicClient.ts
    geminiClient.ts               # URLクエリパラメータのAPIキーをログ・エラーに出さないよう内部で徹底する(6.4節)
    providerRegistry.ts           # provider種別 → クライアント実装のマッピング

  features/                      # 画面。F番号は対応する機能要件
    classes/
      ClassManagementPage.tsx      # F1
      StudentRosterPage.tsx         # F2
    timetable/
      TimetableMasterPage.tsx       # F3
      WeeklyTimetablePage.tsx        # F4
    lessonLog/
      LessonLogPage.tsx              # F5
      MemoInput.tsx
    studentMemos/
      StudentMemoListPage.tsx        # F6
    comments/
      CommentGenerationPage.tsx      # F7, F8
      CommentEditor.tsx               # F9
    settings/
      SettingsPage.tsx                # 設定画面。AIプロバイダ・APIキー設定(Part 2・未実装)+エクスポート/インポート(F10、実装済み)
                                        # を1画面にまとめる(2026-08-11、screens.md「設定画面」参照)
    layout/
      Header.tsx                       # 全体レイアウト(F1切替)。クラス切替セレクタ+Navを配置
      Nav.tsx                           # 主要ナビゲーション(3グループにグルーピング、タブレット幅で格納メニュー化)
      classSelection.ts                  # 選択中クラスIDの解決(AppStateに含めないApp.tsxローカルUI状態の補助関数)
      ReminderBanner.tsx               # F12(日次バックアップ促し)
      SaveErrorBanner.tsx               # F13(保存容量超過時のグローバルエラーバナー、新規)
      YearEndCleanupBanner.tsx          # 年度末クリーンアップ促し(4.5節、新規)

  components/                    # 汎用UI(ドメイン非依存)。一覧はdocs/design/components.mdを正とする
    Button.tsx
    Input.tsx
    Textarea.tsx
    Select.tsx
    DatePicker.tsx
    Toggle.tsx
    Tabs.tsx
    Table.tsx
    tableHelpers.ts               # Tableのセル表示・rowId解決の純粋関数(単体テスト対象)
    Card.tsx
    Badge.tsx
    Banner.tsx
    ErrorMessage.tsx
    Modal.tsx
    ConfirmDialog.tsx             # F10のインポート確認、年度末データ削除確認、その他確認全般で再利用。Modalのプリセット
    EmptyState.tsx
    FileInput.tsx
    Spinner.tsx                    # Part 2(T-115)で追加

  errors/
    AppError.ts                  # エラー型階層(6章)
    errorMessages.ts              # エラーコード→日本語メッセージの一元管理
    sanitize.ts                   # エラーメッセージからURL・キーらしき文字列を除去するユーティリティ(6.4節)

test/
  unit/                          # domain/ の純粋関数テスト(当面はこれのみ)

docs/
  requirements.md
  data-model.md
  design.md
index.html                       # CSPをmetaタグで設定(6.4節)
vite.config.ts
tsconfig.json
package.json
```

コンポーネントテスト用ディレクトリ・E2Eディレクトリは、仕様が確定し導入する段階で追加する(7章)。

### 3.1 画面遷移state(`App.tsx`)

`AppState`(4章)は永続化対象のドメインデータのみを持ち、「今どの画面を表示しているか」「遷移先の画面に渡す初期選択状態」は含まない。これらは`App.tsx`がローカルに保持する、永続化されないUI状態として別に管理する。

```ts
type ScreenId =
  | "weeklyTimetable" | "timetableMaster" | "classManagement" | "studentRoster"
  | "lessonLog" | "studentMemoList" | "commentGeneration" | "settings";

// 画面ごとに渡しうる初期選択state。増える場合はここに画面名をキーとして追記する
interface ScreenParams {
  studentMemoList?: { classGroupId: string; studentId: string };
  lessonLog?: { date: ISODate; period: Period };
}

// App.tsx
const [screen, setScreen] = useState<ScreenId>("weeklyTimetable");
const [screenParams, setScreenParams] = useState<ScreenParams>({});
const [previousScreen, setPreviousScreen] = useState<ScreenId | null>(null);

function navigateTo<S extends ScreenId>(next: S, params?: ScreenParams[S]): void {
  setPreviousScreen(screen);
  setScreen(next);
  setScreenParams((prev) => ({ ...prev, [next]: params }));
}
```

生徒名簿画面・授業記録画面から生徒別メモ一覧画面への遷移(screens.md「生徒別メモ一覧画面」2026-08-08節)は、`navigateTo("studentMemoList", { classGroupId, studentId })`のように呼び出す。`StudentMemoListPage`は`screenParams.studentMemoList`が渡されていればそのクラス・生徒を初期選択し、渡されていなければヘッダーの「選択中のクラス」と該当クラスの先頭の生徒をデフォルトにする。URLクエリパラメータは使わない(1章、URLルーティングを使わない方針)。

週次時間割画面から授業記録画面への遷移(screens.md「週次時間割画面」2026-08-10節、2026-08-10 追加): マス編集モーダル内のリンクから`navigateTo("lessonLog", { date, period })`のように呼び出す(`date`はモーダルが開いている曜日・週から計算した実際の日付)。`LessonLogPage`は`screenParams.lessonLog`が渡されていればその日付・時限を初期選択し、渡されていなければ当日の日付・1時限目をデフォルトにする。

**戻る操作**(screens.md「生徒別メモ一覧画面」2026-08-10節、2026-08-10 追加): `previousScreen`は`navigateTo`が呼ばれるたびに「切り替わる前の画面」で上書きされる、直前の1画面のみを覚える単純な仕組み(複数階層の履歴は持たない)。画面側の「戻る」操作は`navigateTo(previousScreen)`を呼ぶだけでよい(`previousScreen`がnullの場合、つまり起動直後で遷移元が無い場合は「戻る」操作自体を表示しない)。ブラウザの戻る/進むを使わない方針(1章)と同様、この機構もURL・ブラウザ履歴には依存しない。この仕組みは画面固有ではなく`App.tsx`が一元管理するため、生徒別メモ一覧画面だけでなく授業記録画面(screens.md「授業記録画面」2026-08-10節)でも同じ`previousScreen`をそのまま使い回している(2026-08-10、`AppShell`で実装済み)。

**画面またぎで保持したい表示state**(2026-08-10 追加): 各画面コンポーネントは`main`内で`screen === "..."`の条件付きレンダリングによって出し入れされるため、画面を離れるたびにアンマウントされ、コンポーネント内の`useState`は失われる。週次時間割画面の表示中の週(`weekStartDate`)のように、他画面へ行って「戻る」で帰ってきたときも保持しておきたい表示stateは、その画面コンポーネント内ではなく`AppShell`側の`useState`として保持し、値と更新関数をpropsとして画面コンポーネントに渡す(`weekStartDate`/`onWeekStartDateChange`)。`screenParams`(遷移先へ渡す一度きりの初期値)とは役割が異なる点に注意。

## 4. データモデル(詳細)

### 4.1 永続化するルート構造

```ts
type ISODate = string;      // "YYYY-MM-DD"
type ISODateTime = string;  // Date#toISOString()
type DayOfWeek = "mon" | "tue" | "wed" | "thu" | "fri";
type Period = 1 | 2 | 3 | 4 | 5 | 6;
type ShareStatus = "shared" | "private";       // デフォルトは "shared"(要件F5)
type CommentSource = "ai-direct" | "ai-pasted" | "manual";
type AiProvider = "openai" | "anthropic" | "gemini";

interface ClassGroup {
  id: string;
  grade: number | "特支";         // F1で1回だけ入力、以後は自動参照。特別支援学級等、学年をまたぐクラスは"特支"
  classNumber: number;           // 作成順の自動連番。仮名コード生成に使用
  displayName: string;           // 「3年2組」「ひまわり組」等
  createdAt: ISODateTime;
}

interface Student {
  id: string;
  classGroupId: string;          // FK
  attendanceNumber: number;      // (classGroupId, attendanceNumber) で一意
  name: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

interface Subject {
  id: string;
  name: string;                  // 教員1人につき共通の科目一覧(クラスに依存しない)
  sortOrder: number;
}

// 教員1人につき1つ(教科担任制対応)。起算日はクラスではなくここで管理する
interface TimetableSettings {
  baseDate: ISODate | null;      // F3のマスタ保存が完了するまでnull
}

interface TimetableMasterSlot {
  id: string;
  dayOfWeek: DayOfWeek;
  period: Period;                // (dayOfWeek, period) で一意(教員1人につき単一マスタ)
  subjectId: string;             // FK
  classGroupId: string;          // FK。このマスがどのクラス向けかを示す(一括モードでは全マス共通、教科担任制モードではマスごとに異なりうる)
}

interface WeeklyTimetableOverride {
  id: string;
  weekStartDate: ISODate;        // その週の月曜日の実日付。(weekStartDate, dayOfWeek, period) で一意
  dayOfWeek: DayOfWeek;
  period: Period;
  subjectId: string | null;      // FK。null = このフィールドは上書きしない(常にTimetableMasterSlotの現在値を参照する)
  classGroupId: string | null;   // FK。null = このフィールドは上書きしない(常にTimetableMasterSlotの現在値を参照する)
  // subjectId・classGroupIdは独立に上書きできる(教科担任制の代講等)。両方nullのレコードは存在しない
  // (pruneRedundantOverridesが行ごと削除する。2026-08-08 修正: 旧仕様では両フィールドが常に非null必須で、
  // 未変更フィールドも保存時点の値にスナップショットされマスタの後続変更に追従しなかった)
}

interface Memo {
  id: string;
  studentId: string;             // FK
  subjectId: string;             // FK。記録時点のスナップショット
  date: ISODate;
  period: Period;                 // (studentId, subjectId, date, period) で一意
  text: string;
  shareStatus: ShareStatus;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

interface Comment {
  id: string;
  studentId: string;             // FK。Memoへの参照は持たない
  periodStart: ISODate | null;   // 手動作成時はnull
  periodEnd: ISODate | null;
  targetLength: number | null;
  text: string;
  source: CommentSource;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

interface Settings {
  aiProvider: AiProvider | null;
  apiKey: string | null;         // エクスポート対象外(4.3節)。年度末クリーンアップでも保持する(4.5節)
  model: string | null;
}

interface BackupState {
  lastExportedAt: ISODateTime | null;      // エクスポート対象外
  reminderDismissedDate: ISODate | null;   // 日次バックアップバナーを閉じた日付。エクスポート対象外
  yearEndCleanupDoneForFiscalYear: number | null; // 年度末クリーンアップ済みの年度(4月始まり)。エクスポート対象外
}

interface AppState {
  schemaVersion: number;         // 1固定で運用開始(4.4節)
  classGroups: ClassGroup[];
  classNumberWatermarks: Partial<Record<string, number>>; // 学年区分(グレードの文字列化、または"特支")ごとの
                                  // classNumber最大値。クラス削除後も減らさず、削除済み番号を再利用しない(F1、7.2節の未決事項を解消)
  students: Student[];
  subjects: Subject[];             // MVPでは科目管理UIを設けず、`createEmptyAppState()`が固定11科目を
                                  // 初期シードする(2026-08-10、docs/tasks.md T-124c参照)。以後は
                                  // ユーザーの`AppState`にそのまま保持され続けるのみで、追加・編集はできない。
                                  // このフィールド導入前に保存されたAppState(subjectsが無い/空)を読み込む場合は、
                                  // `storage/localStorageRepository.ts`の`load()`が同じ固定シードで補完する
                                  // (classNumberWatermarksの後方互換対応と同様の考え方)
  timetableSettings: TimetableSettings;
  timetableMasterSlots: TimetableMasterSlot[];
  weeklyTimetableOverrides: WeeklyTimetableOverride[];
  memos: Memo[];
  comments: Comment[];
  settings: Settings;
  backupState: BackupState;
}
```

localStorageのキーは `kyoshitsu-note:v1` とする。

### 4.2 導出値(保存しない計算フィールド)

| 導出値 | 計算元 | 実装場所 |
|---|---|---|
| 仮名コード(例:`1-03-10`。`grade`が`"特支"`の場合は`特-04-07`のように学年部分が`"特"`になる) | `ClassGroup.grade` + `ClassGroup.classNumber` + `Student.attendanceNumber` | `domain/pseudonym.ts` |
| 週番号・週の日付範囲表示(例:「8/3〜 第1週」) | `TimetableSettings.baseDate` + 対象日 | `domain/week.ts` |
| ある日・時限の実効科目 | `WeeklyTimetableOverride.subjectId`(non-nullならそちら) → `TimetableMasterSlot.subjectId`(nullならフォールバック) | `domain/timetable.ts` |
| ある日・時限の実効クラス | `WeeklyTimetableOverride.classGroupId`(non-nullならそちら) → `TimetableMasterSlot.classGroupId`(nullならフォールバック) | `domain/timetable.ts` |
| 日次バックアップバナーの表示要否 | 当日日付 + `BackupState.lastExportedAt` + `BackupState.reminderDismissedDate` | `domain/backupReminder.ts`。アプリ起動時・画面切り替え時にのみ評価する(1章) |
| 年度末クリーンアップの要否 | 当日日付 + `BackupState.yearEndCleanupDoneForFiscalYear` + データの有無 | `domain/yearEndCleanup.ts`(4.5節) |

### 4.3 エクスポート対象データ

```ts
type ExportedSettings = Omit<Settings, "apiKey">;
type ExportedData = Omit<AppState, "settings" | "backupState"> & {
  settings: ExportedSettings;
};
```

インポート時は`ExportedData`を`domain/validators.ts`の自前検証関数で検証し、現在の`Settings.apiKey`と`BackupState`は温存したまま、それ以外のフィールドをインポート内容で置き換える。ファイルサイズが20MBを超える場合はパースを行わずエラーとする(20MBの根拠は4.6節)。

### 4.4 スキーマバージョニング方針(縮小)

`schemaVersion`フィールドは将来のために残すが、v1のみで運用を開始し、事前に汎用的なマイグレーション基盤(バージョン間変換関数の鎖など)は構築しない。破壊的なスキーマ変更が必要になった時点で、個別に移行方法を設計する。

この判断は、4.5節の年度末クリーンアップ運用と整合している。教員は年度末にデータをエクスポートしてローカルを空にする運用を前提とするため、「何年も前の古いスキーマバージョンのデータを未来永劫読み込めるようにする」という要求が構造的に生じにくい。個人開発・軽量設計の前提(冒頭)のもとでは、使われるかどうか分からない移行基盤を先に作り込むことを避ける。

### 4.5 年度末クリーンアップ

複数年度にわたるデータ累積を前提としない運用とするため、以下の機能を追加する(要件定義書にはまだ明文化されていないため、`docs/requirements.md`側の更新が別途必要)。

```ts
function getFiscalYear(date: ISODate): number; // 4月始まり。1〜3月はその年の前年度扱い

function shouldPromptYearEndCleanup(params: {
  today: ISODate;
  hasAnyData: boolean;
  yearEndCleanupDoneForFiscalYear: number | null;
}): boolean;
```

**挙動**:
- 3月中、または4月以降で当該年度のクリーンアップが未実施のままデータが残っている場合、`<YearEndCleanupBanner>`(日次バックアップバナーとは別のバナー)を表示する。
- 教員が「エクスポートして削除」を実行すると、(1) 通常のエクスポート処理を実行し、(2) 成功後に`<ConfirmDialog>`で二重確認のうえ、`classGroups`〜`comments`までの学務データを全消去する。`settings`(APIキー含む)は年度をまたいでも有用なため消去しない。
- 消去後、`backupState.yearEndCleanupDoneForFiscalYear`に当該年度を記録し、同年度内は再度promptしない。

### 4.6 インポートファイルサイズ上限(20MB)の根拠

localStorageの容量上限(ブラウザ依存、通常5〜10MB程度)を超えるデータはそもそも保存できないため、本ツールが出力した正規のエクスポートファイルは、7クラス×40人規模で運用しても数MB〜十数MB程度に収まる(容量超過はF13が先に検知する)。安全マージンを見て20MBを上限とし、これを超えるファイルは`JSON.parse`を実行せずに拒否する(6.2節)。

### 4.7 localStorage前提の見直しが必要になった場合の影響

将来IndexedDBへの移行が必要になった場合は、`storage/localStorageRepository.ts`のインターフェース(`load()`/`save()`)を変更せずに実装のみ差し替えられるよう、状態管理層(`state/`)はストレージの実装詳細に依存しない設計とする。ただしF13の同期的なエラー検知の仕組みは、非同期APIに合わせて作り直しが必要になる。

## 5. 主要なAPI・関数・コンポーネントのインターフェース

### 5.1 永続化層

```ts
type SaveResult =
  | { ok: true }
  | { ok: false; error: "quota-exceeded" | "unknown" };

interface LocalStorageRepository {
  load(): AppState;              // キー不在・破損時はデフォルトの空AppStateを返す
  save(state: AppState): SaveResult;
}
```

`state/reducer.ts`は状態変更のたびに直接`save()`を呼ばず、`storage/debounce.ts`のデバウンス関数を介して500ms後にまとめて呼び出す(F5のメモ入力のような連続した変更での性能劣化を避けるため、2章)。ただしF10のインポートなど「即座に確定させたい操作」は、デバウンスをバイパスして同期的に`save()`を呼ぶ。

### 5.2 ドメインロジック

```ts
// pseudonym.ts
function buildPseudonymCode(grade: number | "特支", classNumber: number, attendanceNumber: number): string;
// gradeが"特支"の場合、コード内の学年部分(1文字)は"特"になる(例: "特-04-07")
function resolveStudentByPseudonymCode(
  code: string,
  classGroups: ClassGroup[],
  students: Student[]
): Student | null;

// week.ts
function getWeekStartDate(referenceDate: ISODate): ISODate;
function calculateWeekNumber(baseDate: ISODate, weekStartDate: ISODate): number;
function formatWeekLabel(weekStartDate: ISODate, weekNumber: number): string;

// timetable.ts
function resolveEffectiveSlot(params: {
  weekStartDate: ISODate;
  dayOfWeek: DayOfWeek;
  period: Period;
  masterSlots: TimetableMasterSlot[];
  overrides: WeeklyTimetableOverride[];
}): { subjectId: string; classGroupId: string } | null;
// overrideのsubjectId・classGroupIdはそれぞれ独立にnull許容(4.1節)。フィールドごとに、
// override側がnullでなければその値、nullならmasterSlotsの値を採用する(真の意味でフィールド単位に独立したフォールバック)

function pruneRedundantOverrides(params: {
  masterSlots: TimetableMasterSlot[];
  overrides: WeeklyTimetableOverride[];
}): WeeklyTimetableOverride[];
// 各overrideについて、対応するmasterSlot(dayOfWeek+period一致)の現在値とフィールドごとに比較する。
// subjectIdが一致すればoverride.subjectIdをnullに戻し、classGroupIdが一致すればoverride.classGroupIdをnullに戻す。
// 結果として両フィールドがnullになったoverrideは配列から除外する(行ごと削除)。
// SAVE_TIMETABLE_MASTER・SAVE_WEEKLY_OVERRIDE の両reducerが保存直後に必ず呼び出し、
// 「マスタと値が一致するフィールドを個別変更として残さない」という不変条件(6.3節)を保証する

// csvImport.ts
interface StudentImportRow { attendanceNumber: number; name: string; }
interface StudentImportError { rowNumber: number; raw: string; reason: "missing-field" | "duplicate-attendance-number" }
interface StudentImportResult { validRows: StudentImportRow[]; errors: StudentImportError[]; }
function parseStudentImport(raw: string, existingStudents: Student[]): StudentImportResult;

// promptBuilder.ts
interface PromptBuildParams {
  student: Student;
  classGroup: ClassGroup;
  memos: Memo[];        // shareStatus === "shared" かつ期間内に絞り込み済みのものを渡す
  targetLength: number;
}
function buildCommentPrompt(params: PromptBuildParams): string;
function replacePseudonymWithRealName(text: string, classGroups: ClassGroup[], students: Student[]): {
  text: string;
  matched: boolean;
};

// validators.ts(自前検証、Zod不使用)
function validateImportFile(file: File): { ok: true } | { ok: false; reason: "too-large" };
function validateImportedData(json: unknown): { ok: true; data: ExportedData } | { ok: false; reason: string };

// backupReminder.ts
function shouldShowDailyBackupReminder(params: {
  today: ISODate;
  lastExportedAt: ISODateTime | null;
  reminderDismissedDate: ISODate | null;
}): boolean; // アプリ起動時・画面切り替え時にのみ呼び出す(1章)

// yearEndCleanup.ts
function getFiscalYear(date: ISODate): number;
function shouldPromptYearEndCleanup(params: {
  today: ISODate;
  hasAnyData: boolean;
  yearEndCleanupDoneForFiscalYear: number | null;
}): boolean;
```

### 5.3 AIプロバイダ連携

```ts
interface AiClient {
  generateComment(params: { apiKey: string; model: string; prompt: string }): Promise<string>;
}
```

| プロバイダ | エンドポイント | 認証方式 | ブラウザ直接呼び出しに必要な追加対応 |
|---|---|---|---|
| OpenAI | `POST https://api.openai.com/v1/chat/completions` | `Authorization: Bearer <key>` | なし |
| Anthropic | `POST https://api.anthropic.com/v1/messages` | `x-api-key: <key>` | `anthropic-dangerous-direct-browser-access: true` ヘッダーが必須 |
| Google Gemini | `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key=<key>` | URLクエリパラメータにAPIキー | **キー露出回避ルール(6.4節)を必ず適用する** |

いずれも`fetch`ベースの薄いラッパーとし、HTTPステータスコードを共通のエラー型(6章)に正規化する。生の`Error`やレスポンスボディをそのままthrow/表示せず、必ず`errors/sanitize.ts`を経由させる。

### 5.4 主要コンポーネント(代表例)

| コンポーネント | 主なprops | 対応F |
|---|---|---|
| `<WeeklyTimetableGrid>` | `weekStartDate`, `slots: { dayOfWeek, period, subjectId, classGroupId }[]`, `onChangeSlot(dayOfWeek, period, { subjectId, classGroupId })` | F4(教員1人につき1つの時間割を表示。`classGroupId`は各マスの表示用でありprops側での絞り込みは行わない。週次の個別変更では`subjectId`・`classGroupId`をそれぞれ独立に変更できる) |
| `<TimetableMasterGrid>` | `mode: "bulk" \| "perSlot"`, `bulkClassGroupId`, `slots: { dayOfWeek, period, subjectId, classGroupId }[]`, `onChangeMode(mode)`, `onChangeSlot(dayOfWeek, period, { subjectId, classGroupId })` | F3(`<WeeklyTimetableGrid>`とはprops形状は似るが別コンポーネント。編集不可のF4と異なり全マス編集可能で、`mode`に応じて画面上部のクラス選択とマスごとのクラス選択の表示を切り替える責務を持つ。`mode`を`"bulk"`から`"perSlot"`へ、またはその逆へ変更しても`slots`自体は書き換えない(表示の出し分けのみ)) |
| `<MemoInput>` | `student`, `subjectId`, `date`, `period`, `existingMemo`, `onSave(text, shareStatus)` | F5(初期状態は氏名のみの折りたたみ行。タップ/クリックで展開すると内部でTextarea・Toggle・保存ボタンを表示する。展開状態はコンポーネント内のローカルUI状態で、複数行を同時に展開できる。`existingMemo`がある場合は折りたたみ状態でも「入力済み」の印を表示する) |
| `<StudentMemoList>` | `studentId`, `sortMode: "date" \| "subject"`, `onToggleShareStatus(memoId)` | F6 |
| `<CommentGenerationPanel>` | `student`, `hasApiKey: boolean`, `onGenerated(comment)` | F7, F8 |
| `<ConfirmDialog>` | `message`, `onConfirm()`, `onCancel()` | F10、年度末削除ほか共通 |
| `<ReminderBanner>` | `visible`, `onDismiss()` | F12 |
| `<YearEndCleanupBanner>` | `visible`, `onExportAndDelete()` | 4.5節(新規) |

## 6. エラーハンドリング方針

### 6.1 エラー型階層

```ts
abstract class AppError extends Error {
  abstract readonly code: string;
}

class StorageQuotaExceededError extends AppError { readonly code = "storage/quota-exceeded"; }
class StorageUnknownError extends AppError { readonly code = "storage/unknown"; }

class AiAuthError extends AppError { readonly code = "ai/auth"; }
class AiRateLimitError extends AppError { readonly code = "ai/rate-limit"; }
class AiNetworkError extends AppError { readonly code = "ai/network"; }

class ImportValidationError extends AppError { readonly code = "import/invalid-format"; }
class ImportTooLargeError extends AppError { readonly code = "import/too-large"; }
```

`errors/errorMessages.ts` で `code → 日本語メッセージ` を一元管理する。

### 6.2 要件とエラーハンドリングの対応

| 要件 | 発生源 | 処理方針 |
|---|---|---|
| F7: AI認証・レート制限エラー | `ai/*Client.ts` | HTTPステータス401/403→`AiAuthError`、429→`AiRateLimitError`、それ以外→`AiNetworkError`。所感は保存せず直前の状態を維持 |
| F13: localStorage容量超過 | `storage/localStorageRepository.ts` | `save()`が`{ ok: false, error: "quota-exceeded" }`を返す。状態は確定させずUIにエラーとエクスポート導線を表示 |
| F10: インポート形式不正 | `domain/validators.ts` | 自前検証関数の失敗を`ImportValidationError`として表示。状態は変更しない |
| F10: インポートファイルサイズ超過(20MB) | `domain/validators.ts` | `File.size`をパース前にチェックし、超過時は`ImportTooLargeError`として`JSON.parse`自体を実行しない(4.6節) |
| F10: インポート中の容量超過ロールバック | `storage/localStorageRepository.ts` + `state/reducer.ts` | 新しい`AppState`をメモリ上に構築→1回の`save()`で書き込み、という単一トランザクション的処理により、失敗時は状態を確定させないだけで済む |
| F8: 仮名コード未検出 | `domain/promptBuilder.ts` | `matched: false`をUIに返し、`ConfirmDialog`で続行可否を教員に委ねる(失敗ではなく確認事項として扱う) |
| F3: 起算日未入力での保存 | `state/reducer.ts` | 6.3節参照 |

### 6.3 F3(時間割マスタ)のアトミック検証

曜日・時限の割当と起算日を同時に保存しなければならない制約(要件F3)は、reducerレベルで保証する。UI側の入力チェックのみに頼らない。

```ts
// action: SAVE_TIMETABLE_MASTER
// payload: { slots: {dayOfWeek, period, subjectId, classGroupId}[], baseDate: ISODate | null }
```

`classGroupId`はマスタが教員1人につき1つ(教科担任制対応、4.1節)であるため、スロットごとに保持する。一括モード(画面上部で選択した1つのクラス)・教科担任制モード(マスごとに選択)のどちらで入力しても、reducerに渡る`payload`の形は同じであり、モードの違いはUI層(`features/timetable/TimetableMasterPage.tsx`)のみで吸収する。

reducerは`payload.baseDate`が`null`または空文字列の場合、このactionを**まるごと無視**し(状態を一切変更せず)、`ValidationError`相当の結果をUIに返す。曜日・時限の割当だけを部分的に保存することは、reducerの実装上そもそもできない構造にする(スロットの配列と起算日を分離した別々のactionにしない)。

`SAVE_TIMETABLE_MASTER`の保存が成功した直後、reducerは必ず`domain/timetable.ts`の`pruneRedundantOverrides({ masterSlots, overrides })`を呼び出し、`weeklyTimetableOverrides`を更新後の値に置き換える。これは各overrideの`subjectId`・`classGroupId`をフィールド単位でマスタの新しい値と比較し、一致したフィールドをnullへ戻す処理であり、単純な行削除ではない(4.1節)。両フィールドがnullになった行だけが配列から取り除かれる。これにより、マスタの変更によって既存の週次個別変更(F4)の一部または全部がマスタの値と一致してしまった場合、一致した分だけが自動的に取り消される。

```ts
// action: SAVE_WEEKLY_OVERRIDE
// payload: { weekStartDate, dayOfWeek, period, subjectId: string | null, classGroupId: string | null }
```

`payload`の`subjectId`・`classGroupId`は、UI(週次時間割画面のマス編集モーダル)がそれぞれ独立に決定する。モーダルを開いた時点の表示値(実効科目・実効クラス、4.2節)から実際に変更されたフィールドだけを非nullで送り、変更していないフィールドはnullを送る(=「このフィールドは上書きしない」の意思表示)。reducerはフィールドごとに、対応する`TimetableMasterSlot`の現在値と一致するかを確認し、一致するフィールドはnullに強制する(たとえUIが誤って非nullで送ってきても、マスタと同じ値でoverrideを作らせない)。保存後に両フィールドがnullになる場合は`WeeklyTimetableOverride`を作成・更新せず、既存レコードがあれば削除する(=「マスタの内容に戻す」と同じ結果)。どちらか一方でも非nullが残る場合は、そのフィールドだけを持つレコードとして作成・更新する。

### 6.4 セキュリティ方針

**APIキー露出の回避**:
- 生のfetchエラー・レスポンスボディ・リクエストURLを、そのままログ出力・画面表示・`Error.message`に含めない。すべて`errors/sanitize.ts`の`sanitizeErrorMessage()`を経由させ、URLクエリパラメータやAPIキーらしき文字列(`key=`, `Authorization`, `x-api-key`等のパターン)を除去してから`AppError`を構築する。
- Geminiクライアント(URLクエリパラメータ方式、5.3節)は特に、リクエストURLをそのままthrow/console出力しないことを実装ルールとして徹底する。

**Content Security Policy**: 静的ホスティング(配布先未定)でもHTTPレスポンスヘッダーに頼らず設定できるよう、`index.html`に`<meta http-equiv="Content-Security-Policy">`で`connect-src`をOpenAI/Anthropic/Google Geminiの3ドメインと`'self'`のみに制限する。依存パッケージが供給網侵害を受けても、任意の外部ドメインへAPIキーを持ち出す経路をブラウザレベルで塞ぐ。

**依存パッケージの監視**: GitHubのDependabot(自動化され継続的な運用負荷がほぼゼロ)を有効化し、依存の脆弱性アラートを受け取る。個人開発・軽量設計の前提(冒頭)と矛盾しない、費用対効果の高い対策として採用する。

**XSS対策**: メモ本文・CSVインポートした氏名・AI生成した所感文は、いずれもReactのJSX子要素として描画し、`dangerouslySetInnerHTML`を一切使用しない。Reactのデフォルトエスケープに委ねる。将来リッチテキスト表示等が必要になった場合は、DOMPurify等のサニタイズ済みライブラリの追加を別途検討する。

### 6.5 例外処理の境界

- `domain/`配下の純粋関数は原則として例外を投げない。
- 例外を投げてよいのは`storage/`・`ai/`のI/O境界のみとし、`state/reducer.ts`ではI/O層のPromiseを`try/catch`で受けて`AppError`に変換する。
- UI層(`features/`)は個別に`try/catch`を書かず、共通の`<ErrorMessage>`または`<ConfirmDialog>`を通じてエラー・確認事項を表示する。

## 7. テスト方針

### 7.1 段階的導入方針

要件定義書には未決事項(CSVフォーマット詳細、文字数指定のUI形式など)がまだ複数残っており、UIの挙動そのものが確定しきっていない。この段階でコンポーネントテスト・E2Eテストの体制を先に固めると、仕様変更のたびに書き直しコストが発生する。そのため、テスト整備を次の2段階に分ける。

**フェーズ1(現在)**: `domain/`配下の純粋関数のみをVitestで単体テストする。業務ルール(仮名コードの衝突回避、週次上書きの起算日変更耐性、時間割変更後のメモのスナップショット固定、年度末クリーンアップの要否判定など)はすべてここに集約されているため、最も安定していてテストの投資対効果が高い。

**フェーズ2(主要画面の仕様が固まった後)**: React Testing Libraryによるコンポーネントテスト、Playwrightによる E2Eスモークテストを機能単位で追加する。導入時期・対象範囲は、仕様が固まった機能から順次判断する。

### 7.2 フェーズ1の重点対象

- `pseudonym.ts`: 学年・組番号・出席番号の桁境界で仮名コードが衝突しないこと。逆引きが正しい生徒に解決されること。学年が`"特支"`の場合にコードの学年部分が`"特"`になること、`"特"`から始まるコードの逆引きが`grade === "特支"`のクラスに正しく解決されることも検証する。
- `week.ts`: 起算日を含む週が「第1週」になること、年またぎ・うるう年をまたぐ週番号計算、起算日より前の日付を渡した場合の挙動。
- `timetable.ts`: 週次上書きがある場合はそちらが優先され、ない場合はマスタにフォールバックすること。
- `csvImport.ts`: 氏名/出席番号欠落行、出席番号重複行が正しくエラー行として分離されること。
- `promptBuilder.ts`: 生成されるプロンプトに実名が含まれないこと、非共有メモが含まれないこと。
- `validators.ts`: 20MB超のファイルが拒否されること、不正な形式のJSONが拒否されること。
- `backupReminder.ts`: 未エクスポート状態でtrueを返すこと、当日中に一度閉じた後は同日中trueを返さないこと、日付が変わると再度trueを返すこと。
- `yearEndCleanup.ts`: 3月・4月それぞれでのプロンプト要否判定、クリーンアップ済みフラグが正しく機能すること。

### 7.3 フェーズ2で追加予定のシナリオ(参考)

- 新規メモ入力欄の共有区分初期値が「共有する」であること(F5)。
- インポート確認ダイアログでキャンセルした場合に状態が変化しないこと(F10)。
- AI呼び出しの認証エラー・レート制限エラー発生時に、所感が保存されずエラーメッセージにAPIキーが含まれないこと(F7、6.4節)。
- 年度末クリーンアップの「エクスポート→削除」フロー全体(4.5節)。

導入時にPlaywrightでのビルド済みアプリへのE2E実行(プレビューサーバー起動方法、ファイルダウンロード/アップロードのヘッドレスブラウザでの扱い)を具体化する。AI呼び出しは自動テストでは常にモック化し、実APIには接続しない。

### 7.4 CI

現段階では`tsc --noEmit`(型チェック)と`vitest run`(`domain/`の単体テスト)のみをpush時に実行する軽量なCIとする。コンポーネントテスト・E2Eは7.1節フェーズ2の導入に合わせてCIに追加する。デプロイ手順は配布先が未確定のため本書では定義しない。
