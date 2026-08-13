# データモデル(ER図)

`docs/requirements.md` の内容と、その後のヒアリングで確定した設計判断から想定されるデータモデル。すべてのエンティティはサーバーを持たず、ブラウザのlocalStorage内に1つのJSONとして保存される想定(教員1人=1ブラウザ)。

## ER図

```mermaid
erDiagram
    CLASS_GROUP ||--o{ STUDENT : "所属する"
    CLASS_GROUP ||--o{ TIMETABLE_MASTER_SLOT : "割り当てられる(教科担任制:マスごとに参照)"
    SUBJECT ||--o{ TIMETABLE_MASTER_SLOT : "割り当てられる"
    SUBJECT ||--o{ WEEKLY_TIMETABLE_OVERRIDE : "割り当てられる"
    CLASS_GROUP ||--o{ WEEKLY_TIMETABLE_OVERRIDE : "割り当てられる(週次の代講等でマスタと異なるクラスを指定できる)"
    SUBJECT ||--o{ MEMO : "紐づく(記録時点の科目を固定)"
    STUDENT ||--o{ MEMO : "記録される"
    STUDENT ||--o{ COMMENT : "生成される(メモへの参照は持たない)"

    CLASS_GROUP {
        string id PK
        string grade "学年(必須)。TypeScript上の正確な型はdesign.md 4.1節のnumber | \"特支\"を正とする(mermaidの型表記には合併型がないためstringで代用)。通常は数値をそのまま格納するが、特別支援学級等、学年をまたぐクラスの場合は固定値「特支」を格納する(2026-08-06 追加)。F1でクラス作成時に1回だけ入力し、以後は自動参照する"
        int classNumber "組番号(自動付番、仮名コード生成用の内部連番)"
        string displayName "クラス表示名(例:3年2組/ひまわり組)"
        datetime createdAt "組番号の採番順の基準"
    }

    STUDENT {
        string id PK
        string classGroupId FK
        int attendanceNumber "出席番号(classGroupId内で一意)"
        string name
        datetime createdAt
        datetime updatedAt
    }

    SUBJECT {
        string id PK
        string name "教員1人につき共通の科目一覧(クラスに依存しない、2026-08-06 変更)"
        int sortOrder
    }

    TIMETABLE_SETTINGS {
        date baseDate "時間割の起算日(F3で必須)。教員1人につき1つ(クラスごとには持たない、2026-08-06 変更)"
    }

    TIMETABLE_MASTER_SLOT {
        string id PK
        string dayOfWeek "月-金(教員1人につき単一マスタのため、dayOfWeek+periodで一意)"
        int period "1-6"
        string subjectId FK
        string classGroupId FK "このマス(授業)がどのクラス向けかを示す。一括モードでは全マスで同じ値、教科担任制モードではマスごとに異なりうる"
    }

    WEEKLY_TIMETABLE_OVERRIDE {
        string id PK
        date weekStartDate "その週の月曜日の実日付(起算日を後から変更してもズレない)。(weekStartDate+dayOfWeek+periodで一意)"
        string dayOfWeek
        int period
        string subjectId FK "NULL許容。NULLの場合は常にマスタの現在値を参照する(2026-08-08 修正、決定事項10参照)"
        string classGroupId FK "NULL許容。この週・このマスだけ異なるクラスを指定する場合にのみ値を持つ。NULLの場合は常にマスタの現在値を参照する。科目とは独立に変更できる(2026-08-08 修正、決定事項10参照)"
    }

    MEMO {
        string id PK
        string studentId FK
        string subjectId FK "記録時点の科目で固定(スナップショット)。以後の時間割変更は反映しない"
        date date
        int period "1-6(studentId+subjectId+date+periodで一意)"
        string text
        string shareStatus "共有する/共有しない(デフォルト:共有する)"
        datetime createdAt
        datetime updatedAt
    }

    COMMENT {
        string id PK
        string studentId FK
        date periodStart "生成対象期間の開始日(手動作成時はNULL)"
        date periodEnd "生成対象期間の終了日(手動作成時はNULL)"
        int targetLength "目安文字数(手動作成時も入力があれば保存する。2026-08-13修正、追加の設計変更ログ12参照)"
        string text
        string source "ai-direct/ai-pasted/manual"
        datetime createdAt
        datetime updatedAt
    }

    SETTINGS {
        string aiProvider "openai/anthropic/gemini/null"
        string apiKey "エクスポート対象外(F10)"
        string model
    }

    BACKUP_STATE {
        datetime lastExportedAt "F12のリマインダー判定に使用。エクスポート対象外(ローカル専用)"
        date reminderDismissedDate "バナーを閉じた日付。エクスポート対象外(ローカル専用)"
    }
```

`SETTINGS`・`BACKUP_STATE`・`TIMETABLE_SETTINGS` はクラスに紐づかない、ブラウザ単位(教員1人につき1つ)のシングルトン設定のため、上記ER図では他エンティティとの関連線を引いていない。

## 一意制約・派生値の補足

- `STUDENT`: `(classGroupId, attendanceNumber)` が一意(F2の重複エラー要件に対応)
- `TIMETABLE_MASTER_SLOT`: `(dayOfWeek, period)` が一意(教員1人につき単一マスタのため、`classGroupId`は一意制約に含めない。2026-08-06 変更)
- `WEEKLY_TIMETABLE_OVERRIDE`: `(weekStartDate, dayOfWeek, period)` が一意(同上)。`subjectId`・`classGroupId`はどちらもNULL許容で、両方NULLの行は存在しない(存在する場合は`pruneRedundantOverrides`が削除する。決定事項10参照)
- `MEMO`: `(studentId, subjectId, date, period)` が一意(F5の上書き仕様に対応)
- 仮名コードはテーブルに保存せず、`CLASS_GROUP.grade` + `CLASS_GROUP.classNumber` + `STUDENT.attendanceNumber` から都度計算する導出値とする。組番号を将来再利用する運用に変えた場合、下書き段階の仮名コード表示は再計算のたびに変わりうる(未決事項として`docs/requirements.md`に記載済み)

## ヒアリングで確定した設計方針(初期レビュー分)

前回のレビューで指摘した8件について、ヒアリングの結果、以下の方針で確定した。以降このドキュメントに手を入れる場合も、この8件は原則として変更しない(変更する場合は本セクションを直接書き換えず、下の「追加の設計変更ログ」に新しい項目として追記する)。

1. **学年の持たせ方**: `CLASS_GROUP.grade` を必須フィールドとし、クラス作成時(F1)に1回だけ入力する。生徒登録・メモ入力など他の画面では再入力させず、所属クラスから自動参照する。小学校(1〜6)・中高(1〜3)間の範囲検証は行わない。
2. **メモの科目リンク**: `MEMO.subjectId` は記録時点の科目で固定するスナップショットとする。時間割マスタ・週次時間割を後から変更しても、既存メモの科目表示は変わらない。
3. **週次時間割上書きのキー**: `WEEKLY_TIMETABLE_OVERRIDE.weekStartDate` にその週の月曜日の実日付を保持する。起算日を後から変更しても、既存の上書きレコードが指す週はズレない。
4. **所感とメモのトレーサビリティ**: `COMMENT` は `MEMO` への参照を持たない。所感は生成時点の独立したテキストであり、生成後に元メモを削除・編集・共有区分変更しても、確定済みの所感には一切影響しない。
5. **手動作成所感のフィールド**: `COMMENT` テーブルは作成方法(`source`)によらず単一構造とし、`periodStart`/`periodEnd`/`targetLength` は手動作成時にNULLを許容する。
6. **送信済みメモの共有区分変更**: データモデル上の対応(送信日時の記録等)は行わない。共有区分を変更するUI付近に「過去にAIへ送信済みの内容は取り消せません」という注意書きを表示することで対応する(`docs/requirements.md` F6に追記)。
7. **バックアップリマインダー状態**: `BACKUP_STATE`(`lastExportedAt`・`reminderDismissedDate`)はブラウザのローカル専用情報とし、JSONエクスポート/インポートの対象に含めない。
8. **仮名コードの保存要否**: 保存せず、`grade`+`classNumber`+`attendanceNumber` から毎回計算する。組番号が変更された場合は自動的に最新の値で再計算される。

## 追加の設計変更ログ

初期レビュー後、教科担任制対応(2026-08-06〜08)のヒアリングで確定した変更。各項目は**現在の最終状態のみ**を記述する(検討過程での方針転換はここに書かず、必要ならgit履歴を参照する)。

9. **時間割マスタの単位変更**: `TIMETABLE_MASTER_SLOT`・`WEEKLY_TIMETABLE_OVERRIDE`・`SUBJECT`は`CLASS_GROUP`が親となる所有関係(`classGroupId`をキーの一部に含む)から、教員(ブラウザ)単位の単一データへ変更した。`TIMETABLE_MASTER_SLOT`は各スロットが`classGroupId`を参照する形になり(マスごとにどのクラスの授業かを示す)、`SUBJECT`はクラスに依存しないグローバルな一覧になった。起算日も同じ理由で`CLASS_GROUP.timetableBaseDate`から`TIMETABLE_SETTINGS.baseDate`へ移動した。時間割マスタ設定画面(F3)の「一括モード」/「教科担任制モード」はUI上の入力補助であり、データ構造には保存しない(モードによらず、常にスロットごとに`subjectId`・`classGroupId`を持つ)。
    - **副作用(未対応)**: `SUBJECT.sortOrder`もクラス非依存のグローバル値になったため、科目の並び順をクラスごとに変えることはできなくなった。この制約は要件として明示的に検証されていない。また`SUBJECT`を編集・削除するUIは現時点でどの画面にも存在しないが、将来追加する場合は編集がグローバルに全クラスへ波及する(以前のクラス単位所有モデルより影響範囲が広い)ことを踏まえて設計する必要がある。
10. **週次上書きの自動削除とフィールド単位の独立化(2026-08-08 修正)**: `WEEKLY_TIMETABLE_OVERRIDE.subjectId`・`classGroupId`はどちらもNULL許容とし、値を持つフィールドのみがマスタを上書きする。NULLのフィールドは常にマスタの最新値を参照するため、例えば「クラスだけをこの週上書きした」場合、後からマスタの科目を変更しても科目側は追従する(2026-08-08 修正前は両フィールドが常に保存時点の値で固定される「スナップショット」だったため、未変更のフィールド側もマスタの変更に追従しない不具合があった)。`pruneRedundantOverrides`(`domain/timetable.ts`、design.md 5.2節)は、保存の都度フィールドごとにマスタの現在値と比較し、一致するフィールドをNULLへ戻す。両フィールドがNULLになったレコードは行ごと削除する。この処理はF3(マスタ保存後)・F4(週次上書き保存後)の両方から呼び出される。
11. **学年をまたぐクラス(「特支」)への対応**: 特別支援学級等、生徒の学年が混在するクラス(例:ひまわり組)を表現するため、`CLASS_GROUP.grade`は数値だけでなく固定値`"特支"`も取りうるようにした(TypeScript上の型は`number | "特支"`、ER図では`string`と表記)。組番号(`classNumber`)の採番は「特支」を1つの学年区分として扱い、通常学年の連番とは独立してカウントする(例:3年生のクラスが3件、特支のクラスが1件ある場合、特支のクラスの`classNumber`は3年生側の連番と関係なく1になる)。仮名コード生成(`domain/pseudonym.ts`の`buildPseudonymCode`)では、学年が「特支」の場合、コード内の学年部分(1文字)を`"特"`とする(例:特支クラス・組番号04・出席番号07番→`"特-04-07"`)。逆引き(`resolveStudentByPseudonymCode`)もコード先頭が`"特"`の場合は`grade === "特支"`の`CLASS_GROUP`を対象に検索する。
12. **手動作成所感の`targetLength`(2026-08-13 修正)**: 上記5.では「手動作成時は`targetLength`をNULLとする」としていたが、`docs/design/screens.md`(2026-08-11追記、所感生成・編集画面)で目安の文字数をクラス選択の隣に1つだけ置き「AI生成を使わない手動作成でも設定・保存できる」設計に変更されたため、5.の`targetLength`部分は現状と合わない。実装(`state/reducer.ts`の`SAVE_MANUAL_COMMENT`)は入力があればそのまま`targetLength`に保存する(未入力時のみNULL)。`periodStart`/`periodEnd`は引き続き手動作成時は常にNULL(5.の記述のまま変更なし)。
