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
