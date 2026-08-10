# ユーザーフロー

[screens.md](./screens.md) で定義した画面をもとに、主要なユーザーシナリオごとの画面遷移をMermaidで示す。

画面名は screens.md の見出しと一致させている。クラス切替やナビゲーションなど[全体レイアウト(共通ナビゲーション)](./screens.md#全体レイアウト共通ナビゲーション)からはどの画面へも直接移動できるため、その汎用的な移動経路は個々の図には描かず、各シナリオで実際にたどる主経路のみを示す。

---

## 1. 初回登録のフロー

クラス・生徒・時間割マスタが何もない状態から、日常利用を開始できる状態にするまでの流れ。

```mermaid
flowchart TD
    Start(["初めてツールを開く"]) --> CheckClass{"クラスが登録されているか"}
    CheckClass -->|"なし"| ClassMgmt["クラス管理画面<br/>学年・クラス表示名を入力"]
    CheckClass -->|"あり"| Weekly

    ClassMgmt --> ClassSave{"作成を実行"}
    ClassSave -->|"入力不備"| ClassMgmtErr["インラインエラー表示"]
    ClassMgmtErr --> ClassMgmt
    ClassSave -->|"成功"| Roster["生徒名簿画面<br/>CSV/貼り付けで一括登録"]

    Roster --> RosterImport{"インポートを実行"}
    RosterImport -->|"一部行にエラー"| RosterErr["エラー行を一覧表示<br/>正常な行のみ登録"]
    RosterErr --> Roster
    RosterImport -->|"必要な生徒を登録できた"| TimetableMaster["時間割マスタ設定画面<br/>曜日×時限に科目を割当 + 起算日を入力"]

    TimetableMaster --> MasterSave{"保存を実行"}
    MasterSave -->|"起算日が未入力"| MasterErr["起算日エラー表示<br/>保存されない"]
    MasterErr --> TimetableMaster
    MasterSave -->|"成功"| Weekly["週次時間割画面<br/>今週の時間割が表示される"]

    Weekly -.->|"任意(所感を直接生成したい場合)"| Settings["設定画面(AIプロバイダ)<br/>APIキーを登録"]

    Weekly --> Ready(["日常利用を開始できる状態"])
```

**補足**:
- 生徒名簿のインポートは「エラー0件」を必須にしていない。一部の行がエラーでも、登録できた生徒がいれば次工程(時間割マスタ設定)に進める運用を想定している。
- APIキー登録(設定画面)は必須ではない。未設定のままでもプロンプトコピー運用(F8)で所感生成に進めるため、初回登録フローでは任意経路として点線で示している。

---

## 2. メイン機能利用のフロー

初回登録が完了した後、教員が学期を通じて繰り返し行う中心的な操作。

### 2-1. 日常の授業記録サイクル

```mermaid
flowchart TD
    Open(["ツールを開く"]) --> ReminderCheck{"本日まだ<br/>エクスポートしていないか"}
    ReminderCheck -->|"はい"| Banner["バックアップ促しバナー表示"]
    ReminderCheck -->|"いいえ"| Weekly
    Banner --> Weekly["週次時間割画面<br/>今週の時間割を確認"]

    Weekly --> LessonLog["授業記録画面<br/>日付・時限を選択"]
    LessonLog --> InputMemo["生徒ごとにメモを入力<br/>共有区分を確認(初期値: 共有する)"]
    InputMemo --> SaveMemo{"保存を実行"}
    SaveMemo -->|"共有する のまま"| ShareNotice["注意文表示<br/>本文の氏名等はそのままAIへ送信される"]
    ShareNotice --> Saved["メモ保存完了"]
    SaveMemo -->|"共有しない に変更"| Saved

    Saved --> Repeat{"別の授業でも記録するか"}
    Repeat -->|"はい"| LessonLog
    Repeat -->|"いいえ"| Cycle(["この授業記録サイクルを終了"])

    Cycle -.->|"学期末など、振り返りのタイミング"| MemoList["生徒別メモ一覧画面<br/>生徒を選んで過去メモを確認"]
    MemoList --> EditMemo["メモの編集・削除・<br/>共有区分の見直し"]
    EditMemo --> ToComment(["所感生成・編集画面へ<br/>(2-2参照)"])
```

### 2-2. 所感生成・編集フロー

`docs/requirements.md` のF7(直接生成)・F8(プロンプトコピー運用)・F9(確認・編集・手動作成)・F11(仮名化)にまたがる、所感生成・編集画面内の分岐。

```mermaid
flowchart TD
    CommentPage["所感生成・編集画面<br/>生徒・対象期間・目安の文字数を指定"] --> HasKey{"APIキー設定済みか"}

    HasKey -->|"あり(F7)"| DirectGen["生成ボタンを押す"]
    DirectGen --> FirstTime{"所感生成の初回実行か"}
    FirstTime -->|"はい"| PrivacyNotice["注意文表示<br/>共有するメモは仮名化して外部送信される"]
    FirstTime -->|"いいえ"| CheckMemo
    PrivacyNotice --> CheckMemo{"対象期間内に<br/>共有するメモがあるか"}
    CheckMemo -->|"なし"| NoMemo["送信可能なメモがない旨を表示<br/>AIへの送信は行われない"]
    CheckMemo -->|"あり"| CallAI["仮名化したプロンプトをAIへ送信"]
    CallAI --> AIResult{"応答結果"}
    AIResult -->|"成功"| ShowResult["仮名コードを実名に戻して<br/>編集エリアに表示"]
    AIResult -->|"認証/レート制限エラー"| AIError(["エラー詳細は3-5参照<br/>所感は保存されない"])

    HasKey -->|"なし(F8)"| ShowPrompt["プロンプト文字列を表示<br/>(生徒名は仮名コード)"]
    ShowPrompt --> CopyPrompt["コピーして外部のAIチャットへ貼り付け"]
    CopyPrompt --> PastePrompt["得られた所感文を貼り付け欄に入力"]
    PastePrompt --> CheckCode{"対象生徒の仮名コードが<br/>本文に含まれるか"}
    CheckCode -->|"含まれる"| ReplaceName["実名に置き換えて<br/>編集エリアに反映"]
    CheckCode -->|"含まれない"| WarnCode["警告表示<br/>実名へ正しく置換できていない可能性"]
    WarnCode --> ChooseSave{"それでも保存するか"}
    ChooseSave -->|"する"| ReplaceName
    ChooseSave -->|"しない"| CommentPage

    ShowResult --> EditComment["編集エリアでテキストを確認・編集(F9)"]
    ReplaceName --> EditComment
    NoMemo -.->|"AIを使わず自分で書く"| ManualInput["編集エリアに直接入力(手動作成)"]
    ManualInput --> EditComment

    EditComment --> SaveComment["保存<br/>作成方法(直接生成/コピペ運用/手動作成)を記録"]
    SaveComment --> Done(["所感が確定"])
```

---

## 3. エラー発生時のフロー

`docs/requirements.md` の各Given/When/Thenで定義されたエラー処理を、シナリオ単位で切り出したもの。

### 3-1. 生徒名簿インポートエラー(F2)

```mermaid
flowchart TD
    Roster["生徒名簿画面"] --> Import["CSV/貼り付けデータで<br/>インポートを実行"]
    Import --> Validate{"各行を検証"}
    Validate -->|"氏名 または 出席番号が空"| ErrEmpty["エラー行として一覧表示<br/>その行は登録されない"]
    Validate -->|"出席番号がクラス内で重複"| ErrDup["エラー行として一覧表示<br/>その行は登録されない"]
    Validate -->|"問題なし"| Registered["生徒として登録"]
    ErrEmpty --> Fix["教員がデータを修正して再インポート"]
    ErrDup --> Fix
    Fix --> Import
    Registered --> RosterList["生徒一覧に反映される"]
```

### 3-2. 時間割マスタ:起算日未入力エラー(F3)

```mermaid
flowchart TD
    Master["時間割マスタ設定画面"] --> Save["保存を実行"]
    Save --> CheckDate{"起算日が入力されているか"}
    CheckDate -->|"未入力"| DateError["起算日エラー表示<br/>保存されない"]
    DateError --> Master
    CheckDate -->|"入力あり"| SaveOK["マスタと起算日を保存"]
    SaveOK --> Weekly["週次時間割画面が参照可能になる"]
```

### 3-3. バックアップ復元(インポート)時のエラー(F10)

```mermaid
flowchart TD
    Backup["エクスポート/インポート画面"] --> SelectFile["インポートするファイルを選択"]
    SelectFile --> FormatCheck{"JSON形式か・<br/>本ツールの形式と一致するか"}
    FormatCheck -->|"不正"| FormatError["エラーメッセージ表示<br/>既存データは変更されない"]
    FormatError --> Backup
    FormatCheck -->|"正しい"| Confirm{"確認ダイアログ<br/>現在のデータは失われます"}
    Confirm -->|"キャンセル"| Backup
    Confirm -->|"続行"| Writing["インポート内容を書き込み"]
    Writing --> QuotaCheck{"localStorageの<br/>容量上限に達したか"}
    QuotaCheck -->|"達した"| Rollback["インポート全体をロールバック<br/>容量超過エラーを表示"]
    Rollback --> Backup
    QuotaCheck -->|"達していない"| Replaced["現在のデータが<br/>インポート内容に置き換わる"]
```

### 3-4. 保存容量超過エラー(F13、全画面共通)

```mermaid
flowchart TD
    AnySave["任意の画面での保存操作<br/>(メモ・所感・時間割変更など)"] --> Try["localStorageへの保存を試行"]
    Try --> Quota{"容量上限に達しているか"}
    Quota -->|"いいえ"| Success["保存成功"]
    Quota -->|"はい"| Fail["グローバルの保存エラーバナーを表示"]
    Fail --> Prompt["エクスポートしてデータを<br/>整理するよう促す"]
    Prompt --> BackupPage["設定画面(エクスポート/インポート)へ"]
```

### 3-5. AI所感生成のエラー(F7)

```mermaid
flowchart TD
    Generate["所感生成・編集画面で<br/>直接生成を実行(2-2参照)"] --> API["AIプロバイダへプロンプトを送信"]
    API --> Result{"レスポンス"}
    Result -->|"401/403 認証エラー"| AuthErr["認証エラーを表示"]
    Result -->|"429 レート制限エラー"| RateErr["レート制限エラーを表示"]
    Result -->|"成功"| OK["所感文を編集エリアに表示"]
    AuthErr --> Keep["所感は保存されず<br/>直前の状態を維持"]
    RateErr --> Keep
    Keep --> Generate
```

---

## 4. バックアップ(エクスポート)のフロー

エラーを伴わない、日常的なバックアップ操作の正常系。データがlocalStorageのみに保存される本ツールにおいて、メイン機能の利用と並んで重要なシナリオのため独立させている。

```mermaid
flowchart TD
    Trigger{"エクスポートのきっかけ"}
    Trigger -->|"バックアップ促しバナーから"| BackupPage
    Trigger -->|"ナビの「設定」から自分で移動"| BackupPage["設定画面(エクスポート/インポート)"]

    BackupPage --> Export["エクスポートを実行"]
    Export --> Download["JSONファイルがダウンロードされる<br/>(APIキーは含まれない)"]
    Download --> ReminderCleared["本日エクスポート済みとして記録<br/>バックアップ促しバナーが消える"]
```
