# データモデル(ER図)

`docs/requirements.md` の内容と、その後のヒアリングで確定した設計判断から想定されるデータモデル。すべてのエンティティはサーバーを持たず、ブラウザのlocalStorage内に1つのJSONとして保存される想定(教員1人=1ブラウザ)。

## ER図

```mermaid
erDiagram
    CLASS_GROUP ||--o{ STUDENT : "所属する"
    CLASS_GROUP ||--o{ SUBJECT : "設定する"
    CLASS_GROUP ||--o{ TIMETABLE_MASTER_SLOT : "設定する"
    CLASS_GROUP ||--o{ WEEKLY_TIMETABLE_OVERRIDE : "設定する"
    SUBJECT ||--o{ TIMETABLE_MASTER_SLOT : "割り当てられる"
    SUBJECT ||--o{ WEEKLY_TIMETABLE_OVERRIDE : "割り当てられる"
    SUBJECT ||--o{ MEMO : "紐づく(記録時点の科目を固定)"
    STUDENT ||--o{ MEMO : "記録される"
    STUDENT ||--o{ COMMENT : "生成される(メモへの参照は持たない)"

    CLASS_GROUP {
        string id PK
        int grade "学年(必須・数値)。F1でクラス作成時に1回だけ入力し、以後は自動参照する"
        int classNumber "組番号(自動付番、仮名コード生成用の内部連番)"
        string displayName "クラス表示名(例:3年2組/ひまわり組)"
        date timetableBaseDate "時間割の起算日(F3で必須)"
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
        string classGroupId FK
        string name
        int sortOrder
    }

    TIMETABLE_MASTER_SLOT {
        string id PK
        string classGroupId FK
        string dayOfWeek "月-金(classGroupId+dayOfWeek+periodで一意)"
        int period "1-6"
        string subjectId FK
    }

    WEEKLY_TIMETABLE_OVERRIDE {
        string id PK
        string classGroupId FK
        date weekStartDate "その週の月曜日の実日付(起算日を後から変更してもズレない)"
        string dayOfWeek
        int period
        string subjectId FK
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
        int targetLength "目安文字数(手動作成時はNULL)"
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

`SETTINGS` と `BACKUP_STATE` はクラスに紐づかない、ブラウザ単位のシングルトン設定のため、上記ER図では他エンティティとの関連線を引いていない。

## 一意制約・派生値の補足

- `STUDENT`: `(classGroupId, attendanceNumber)` が一意(F2の重複エラー要件に対応)
- `TIMETABLE_MASTER_SLOT`: `(classGroupId, dayOfWeek, period)` が一意
- `WEEKLY_TIMETABLE_OVERRIDE`: `(classGroupId, weekStartDate, dayOfWeek, period)` が一意
- `MEMO`: `(studentId, subjectId, date, period)` が一意(F5の上書き仕様に対応)
- 仮名コードはテーブルに保存せず、`CLASS_GROUP.grade` + `CLASS_GROUP.classNumber` + `STUDENT.attendanceNumber` から都度計算する導出値とする。組番号を将来再利用する運用に変えた場合、下書き段階の仮名コード表示は再計算のたびに変わりうる(未決事項として`docs/requirements.md`に記載済み)

## ヒアリングで確定した設計方針

前回のレビューで指摘した8件について、ヒアリングの結果、以下の方針で確定した。

1. **学年の持たせ方**: `CLASS_GROUP.grade` を必須の数値フィールドとし、クラス作成時(F1)に1回だけ入力する。生徒登録・メモ入力など他の画面では再入力させず、所属クラスから自動参照する。小学校(1〜6)・中高(1〜3)間の範囲検証は行わない。
2. **メモの科目リンク**: `MEMO.subjectId` は記録時点の科目で固定するスナップショットとする。時間割マスタ・週次時間割を後から変更しても、既存メモの科目表示は変わらない。
3. **週次時間割上書きのキー**: `WEEKLY_TIMETABLE_OVERRIDE.weekStartDate` にその週の月曜日の実日付を保持する。起算日を後から変更しても、既存の上書きレコードが指す週はズレない。
4. **所感とメモのトレーサビリティ**: `COMMENT` は `MEMO` への参照を持たない。所感は生成時点の独立したテキストであり、生成後に元メモを削除・編集・共有区分変更しても、確定済みの所感には一切影響しない。
5. **手動作成所感のフィールド**: `COMMENT` テーブルは作成方法(`source`)によらず単一構造とし、`periodStart`/`periodEnd`/`targetLength` は手動作成時にNULLを許容する。
6. **送信済みメモの共有区分変更**: データモデル上の対応(送信日時の記録等)は行わない。共有区分を変更するUI付近に「過去にAIへ送信済みの内容は取り消せません」という注意書きを表示することで対応する(`docs/requirements.md` F6に追記)。
7. **バックアップリマインダー状態**: `BACKUP_STATE`(`lastExportedAt`・`reminderDismissedDate`)はブラウザのローカル専用情報とし、JSONエクスポート/インポートの対象に含めない。
8. **仮名コードの保存要否**: 保存せず、`grade`+`classNumber`+`attendanceNumber` から毎回計算する。組番号が変更された場合は自動的に最新の値で再計算される。
