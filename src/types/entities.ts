export type ISODate = string; // "YYYY-MM-DD"
export type ISODateTime = string; // Date#toISOString()
export type DayOfWeek = "mon" | "tue" | "wed" | "thu" | "fri";
export type Period = 1 | 2 | 3 | 4 | 5 | 6;
export type ShareStatus = "shared" | "private"; // デフォルトは "shared"(要件F5)
export type CommentSource = "ai-direct" | "ai-pasted" | "manual";
export type AiProvider = "openai" | "anthropic" | "gemini";

export interface ClassGroup {
  id: string;
  grade: number | "特支"; // F1で1回だけ入力、以後は自動参照。特別支援学級等、学年をまたぐクラスは"特支"
  classNumber: number; // 作成順の自動連番。仮名コード生成に使用
  displayName: string; // 「3年2組」「ひまわり組」等
  createdAt: ISODateTime;
}

export interface Student {
  id: string;
  classGroupId: string; // FK
  attendanceNumber: number; // (classGroupId, attendanceNumber) で一意
  name: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface Subject {
  id: string;
  name: string; // 教員1人につき共通の科目一覧(クラスに依存しない)
  sortOrder: number;
}

// 教員1人につき1つ(教科担任制対応)。起算日はクラスではなくここで管理する
export interface TimetableSettings {
  baseDate: ISODate | null; // F3のマスタ保存が完了するまでnull
}

export interface TimetableMasterSlot {
  id: string;
  dayOfWeek: DayOfWeek;
  period: Period; // (dayOfWeek, period) で一意(教員1人につき単一マスタ)
  subjectId: string; // FK
  classGroupId: string; // FK。このマスがどのクラス向けかを示す(一括モードでは全マス共通、教科担任制モードではマスごとに異なりうる)
}

export interface WeeklyTimetableOverride {
  id: string;
  weekStartDate: ISODate; // その週の月曜日の実日付。(weekStartDate, dayOfWeek, period) で一意
  dayOfWeek: DayOfWeek;
  period: Period;
  subjectId: string | null; // FK。null = このフィールドは上書きしない(常にTimetableMasterSlotの現在値を参照する)
  classGroupId: string | null; // FK。null = このフィールドは上書きしない(常にTimetableMasterSlotの現在値を参照する)
  // subjectId・classGroupIdは独立に上書きできる(教科担任制の代講等)。両方nullのレコードは存在しない
  // (pruneRedundantOverridesが行ごと削除する)
}

export interface Memo {
  id: string;
  studentId: string; // FK
  subjectId: string; // FK。記録時点のスナップショット
  date: ISODate;
  period: Period; // (studentId, subjectId, date, period) で一意
  text: string;
  shareStatus: ShareStatus;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface Comment {
  id: string;
  studentId: string; // FK。Memoへの参照は持たない
  periodStart: ISODate | null; // 手動作成時はnull
  periodEnd: ISODate | null;
  targetLength: number | null;
  text: string;
  source: CommentSource;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface Settings {
  aiProvider: AiProvider | null;
  apiKey: string | null; // エクスポート対象外(4.3節)。年度末クリーンアップでも保持する(4.5節)
  model: string | null;
}

export interface BackupState {
  lastExportedAt: ISODateTime | null; // エクスポート対象外
  reminderDismissedDate: ISODate | null; // 日次バックアップバナーを閉じた日付。エクスポート対象外
  yearEndCleanupDoneForFiscalYear: number | null; // 年度末クリーンアップ済みの年度(4月始まり)。エクスポート対象外
}
