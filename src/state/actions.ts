import type { StudentImportRow } from "../domain/csvImport";
import type { ExportedData } from "../types/appState";
import type { DayOfWeek, ISODate, ISODateTime, Period, ShareStatus } from "../types/entities";

// F1: クラス管理
export interface CreateClassGroupAction {
  type: "CREATE_CLASS_GROUP";
  payload: { grade: number | "特支"; displayName: string };
}

// F1: クラス削除。生徒が1人以上登録されているクラスは削除できない(reducer側で無視する)
export interface DeleteClassGroupAction {
  type: "DELETE_CLASS_GROUP";
  payload: { classGroupId: string };
}

// F2: 生徒名簿
export interface ImportStudentsAction {
  type: "IMPORT_STUDENTS";
  payload: { classGroupId: string; rows: StudentImportRow[] };
}

export interface UpdateStudentAction {
  type: "UPDATE_STUDENT";
  payload: { studentId: string; name: string; attendanceNumber: number };
}

export interface DeleteStudentAction {
  type: "DELETE_STUDENT";
  payload: { studentId: string };
}

// F3: 時間割マスタ設定(design.md 6.3節)
export interface SaveTimetableMasterAction {
  type: "SAVE_TIMETABLE_MASTER";
  payload: {
    slots: { dayOfWeek: DayOfWeek; period: Period; subjectId: string; classGroupId: string }[];
    baseDate: ISODate | null;
  };
}

// F4: 週次時間割の個別変更(design.md 6.3節)
export interface SaveWeeklyOverrideAction {
  type: "SAVE_WEEKLY_OVERRIDE";
  payload: {
    weekStartDate: ISODate;
    dayOfWeek: DayOfWeek;
    period: Period;
    subjectId: string | null;
    classGroupId: string | null;
  };
}

// F5・F6: 授業記録・生徒別メモ一覧
export interface SaveMemoAction {
  type: "SAVE_MEMO";
  payload: {
    studentId: string;
    subjectId: string;
    date: ISODate;
    period: Period;
    text: string;
    shareStatus: ShareStatus;
  };
}

export interface UpdateMemoShareStatusAction {
  type: "UPDATE_MEMO_SHARE_STATUS";
  payload: { memoId: string; shareStatus: ShareStatus };
}

export interface DeleteMemoAction {
  type: "DELETE_MEMO";
  payload: { memoId: string };
}

// F9: 所感の手動作成・編集(MVP範囲。AI生成経由の所感はPart 2で追加)
export interface SaveManualCommentAction {
  type: "SAVE_MANUAL_COMMENT";
  payload: { studentId: string; text: string; targetLength: number | null };
}

// F12: バックアップリマインダー
export interface DismissBackupReminderAction {
  type: "DISMISS_BACKUP_REMINDER";
  payload: { date: ISODate };
}

export interface RecordExportAction {
  type: "RECORD_EXPORT";
  payload: { exportedAt: ISODateTime };
}

// F10: インポートによる全データ置換(design.md 4.3節・6.2節)
export interface ImportReplaceAction {
  type: "IMPORT_REPLACE";
  payload: { data: ExportedData };
}

export type Action =
  | CreateClassGroupAction
  | DeleteClassGroupAction
  | ImportStudentsAction
  | UpdateStudentAction
  | DeleteStudentAction
  | SaveTimetableMasterAction
  | SaveWeeklyOverrideAction
  | SaveMemoAction
  | UpdateMemoShareStatusAction
  | DeleteMemoAction
  | SaveManualCommentAction
  | DismissBackupReminderAction
  | RecordExportAction
  | ImportReplaceAction;

export function createClassGroup(payload: CreateClassGroupAction["payload"]): CreateClassGroupAction {
  return { type: "CREATE_CLASS_GROUP", payload };
}

export function deleteClassGroup(payload: DeleteClassGroupAction["payload"]): DeleteClassGroupAction {
  return { type: "DELETE_CLASS_GROUP", payload };
}

export function importStudents(payload: ImportStudentsAction["payload"]): ImportStudentsAction {
  return { type: "IMPORT_STUDENTS", payload };
}

export function updateStudent(payload: UpdateStudentAction["payload"]): UpdateStudentAction {
  return { type: "UPDATE_STUDENT", payload };
}

export function deleteStudent(payload: DeleteStudentAction["payload"]): DeleteStudentAction {
  return { type: "DELETE_STUDENT", payload };
}

export function saveTimetableMaster(
  payload: SaveTimetableMasterAction["payload"],
): SaveTimetableMasterAction {
  return { type: "SAVE_TIMETABLE_MASTER", payload };
}

export function saveWeeklyOverride(payload: SaveWeeklyOverrideAction["payload"]): SaveWeeklyOverrideAction {
  return { type: "SAVE_WEEKLY_OVERRIDE", payload };
}

export function saveMemo(payload: SaveMemoAction["payload"]): SaveMemoAction {
  return { type: "SAVE_MEMO", payload };
}

export function updateMemoShareStatus(
  payload: UpdateMemoShareStatusAction["payload"],
): UpdateMemoShareStatusAction {
  return { type: "UPDATE_MEMO_SHARE_STATUS", payload };
}

export function deleteMemo(payload: DeleteMemoAction["payload"]): DeleteMemoAction {
  return { type: "DELETE_MEMO", payload };
}

export function saveManualComment(payload: SaveManualCommentAction["payload"]): SaveManualCommentAction {
  return { type: "SAVE_MANUAL_COMMENT", payload };
}

export function dismissBackupReminder(
  payload: DismissBackupReminderAction["payload"],
): DismissBackupReminderAction {
  return { type: "DISMISS_BACKUP_REMINDER", payload };
}

export function recordExport(payload: RecordExportAction["payload"]): RecordExportAction {
  return { type: "RECORD_EXPORT", payload };
}

export function importReplace(payload: ImportReplaceAction["payload"]): ImportReplaceAction {
  return { type: "IMPORT_REPLACE", payload };
}
