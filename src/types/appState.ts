import type {
  BackupState,
  ClassGroup,
  Comment,
  Memo,
  Settings,
  Student,
  Subject,
  TimetableMasterSlot,
  TimetableSettings,
  WeeklyTimetableOverride,
} from "./entities";

export interface AppState {
  schemaVersion: number; // 1固定で運用開始(4.4節)
  classGroups: ClassGroup[];
  // 学年区分(数値はstring化したもの、または"特支")ごとに、これまで割り当てたclassNumberの最大値。
  // クラス削除後も減らさないことで、削除済みの組番号を再利用しない(仮名コードの過去データとの整合性を保つ)
  classNumberWatermarks: Partial<Record<string, number>>;
  students: Student[];
  subjects: Subject[];
  timetableSettings: TimetableSettings;
  timetableMasterSlots: TimetableMasterSlot[];
  weeklyTimetableOverrides: WeeklyTimetableOverride[];
  memos: Memo[];
  comments: Comment[];
  settings: Settings;
  backupState: BackupState;
}

export type ExportedSettings = Omit<Settings, "apiKey">;

export type ExportedData = Omit<AppState, "settings" | "backupState"> & {
  settings: ExportedSettings;
};
