import { pruneRedundantOverrides } from "../domain/timetable";
import { localStorageRepository } from "../storage/localStorageRepository";
import type { AppState } from "../types/appState";
import type {
  ClassGroup,
  Comment,
  Memo,
  Student,
  TimetableMasterSlot,
  WeeklyTimetableOverride,
} from "../types/entities";
import type { Action } from "./actions";

// 削除されたクラスのclassNumberは欠番のまま進める(要件定義の未決事項を「再利用しない」で解消)。
// 現存するclassGroupsの最大値+1だと、最大番号のクラスを削除した直後の新規作成でその番号を
// 再利用してしまうため、削除されても減らないwatermark(AppState.classNumberWatermarks)を別途持つ
function resolveClassNumberWatermarks(state: AppState): Partial<Record<string, number>> {
  if (state.classNumberWatermarks) {
    return state.classNumberWatermarks;
  }
  // このフィールド導入前に保存されたデータの後方互換: 現存クラスの最大値から補う
  // (導入前は削除機能自体が無かったため、欠番は発生し得ず補完だけで整合する)
  const backfilled: Partial<Record<string, number>> = {};
  for (const group of state.classGroups) {
    const key = String(group.grade);
    backfilled[key] = Math.max(backfilled[key] ?? 0, group.classNumber);
  }
  return backfilled;
}

function nextClassNumber(watermarks: Partial<Record<string, number>>, grade: number | "特支"): number {
  return (watermarks[String(grade)] ?? 0) + 1;
}

function isDuplicateAttendanceNumber(
  students: Student[],
  classGroupId: string,
  attendanceNumber: number,
  excludeStudentId?: string,
): boolean {
  return students.some(
    (s) =>
      s.classGroupId === classGroupId &&
      s.attendanceNumber === attendanceNumber &&
      s.id !== excludeStudentId,
  );
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "CREATE_CLASS_GROUP": {
      const { grade, displayName } = action.payload;
      const watermarks = resolveClassNumberWatermarks(state);
      const classNumber = nextClassNumber(watermarks, grade);
      const newClassGroup: ClassGroup = {
        id: crypto.randomUUID(),
        grade,
        classNumber,
        displayName,
        createdAt: new Date().toISOString(),
      };
      return {
        ...state,
        classGroups: [...state.classGroups, newClassGroup],
        classNumberWatermarks: { ...watermarks, [String(grade)]: classNumber },
      };
    }

    case "DELETE_CLASS_GROUP": {
      const { classGroupId } = action.payload;
      // 生徒が1人以上登録されているクラスは削除できない(action全体を無視する)
      const hasStudents = state.students.some((s) => s.classGroupId === classGroupId);
      if (hasStudents) {
        return state;
      }
      return {
        ...state,
        classGroups: state.classGroups.filter((g) => g.id !== classGroupId),
      };
    }

    case "IMPORT_STUDENTS": {
      const { classGroupId, rows } = action.payload;
      const now = new Date().toISOString();
      const newStudents: Student[] = [];

      for (const row of rows) {
        const alreadyTaken = isDuplicateAttendanceNumber(
          [...state.students, ...newStudents],
          classGroupId,
          row.attendanceNumber,
        );
        if (alreadyTaken) {
          continue;
        }
        newStudents.push({
          id: crypto.randomUUID(),
          classGroupId,
          attendanceNumber: row.attendanceNumber,
          name: row.name,
          createdAt: now,
          updatedAt: now,
        });
      }

      return { ...state, students: [...state.students, ...newStudents] };
    }

    case "UPDATE_STUDENT": {
      const { studentId, name, attendanceNumber } = action.payload;
      const target = state.students.find((s) => s.id === studentId);
      if (!target) {
        return state;
      }
      if (isDuplicateAttendanceNumber(state.students, target.classGroupId, attendanceNumber, studentId)) {
        return state;
      }
      const now = new Date().toISOString();
      return {
        ...state,
        students: state.students.map((s) =>
          s.id === studentId ? { ...s, name, attendanceNumber, updatedAt: now } : s,
        ),
      };
    }

    case "DELETE_STUDENT": {
      const { studentId } = action.payload;
      return { ...state, students: state.students.filter((s) => s.id !== studentId) };
    }

    case "SAVE_TIMETABLE_MASTER": {
      const { slots, baseDate } = action.payload;
      // 起算日が未入力の場合、マスの割当を含めてaction全体を無視する(design.md 6.3節)
      if (baseDate === null || baseDate === "") {
        return state;
      }

      const newMasterSlots: TimetableMasterSlot[] = slots.map((slot) => {
        const existing = state.timetableMasterSlots.find(
          (s) => s.dayOfWeek === slot.dayOfWeek && s.period === slot.period,
        );
        return {
          id: existing?.id ?? crypto.randomUUID(),
          dayOfWeek: slot.dayOfWeek,
          period: slot.period,
          subjectId: slot.subjectId,
          classGroupId: slot.classGroupId,
        };
      });

      const prunedOverrides = pruneRedundantOverrides({
        masterSlots: newMasterSlots,
        overrides: state.weeklyTimetableOverrides,
      });

      return {
        ...state,
        timetableSettings: { baseDate },
        timetableMasterSlots: newMasterSlots,
        weeklyTimetableOverrides: prunedOverrides,
      };
    }

    case "SAVE_WEEKLY_OVERRIDE": {
      const { weekStartDate, dayOfWeek, period, subjectId, classGroupId } = action.payload;
      const masterSlot = state.timetableMasterSlots.find(
        (s) => s.dayOfWeek === dayOfWeek && s.period === period,
      );
      // マスタの現在値と一致するフィールドはnullに強制する(UIが誤って非nullで送ってきても上書きを作らせない)
      const effectiveSubjectId =
        masterSlot !== undefined && subjectId === masterSlot.subjectId ? null : subjectId;
      const effectiveClassGroupId =
        masterSlot !== undefined && classGroupId === masterSlot.classGroupId ? null : classGroupId;

      const existingIndex = state.weeklyTimetableOverrides.findIndex(
        (o) => o.weekStartDate === weekStartDate && o.dayOfWeek === dayOfWeek && o.period === period,
      );

      if (effectiveSubjectId === null && effectiveClassGroupId === null) {
        if (existingIndex === -1) {
          return state;
        }
        return {
          ...state,
          weeklyTimetableOverrides: state.weeklyTimetableOverrides.filter((_, i) => i !== existingIndex),
        };
      }

      if (existingIndex === -1) {
        const newOverride: WeeklyTimetableOverride = {
          id: crypto.randomUUID(),
          weekStartDate,
          dayOfWeek,
          period,
          subjectId: effectiveSubjectId,
          classGroupId: effectiveClassGroupId,
        };
        return { ...state, weeklyTimetableOverrides: [...state.weeklyTimetableOverrides, newOverride] };
      }

      return {
        ...state,
        weeklyTimetableOverrides: state.weeklyTimetableOverrides.map((o, i) =>
          i === existingIndex
            ? { ...o, subjectId: effectiveSubjectId, classGroupId: effectiveClassGroupId }
            : o,
        ),
      };
    }

    case "SAVE_MEMO": {
      const { studentId, subjectId, date, period, text, shareStatus } = action.payload;
      const existingIndex = state.memos.findIndex(
        (m) =>
          m.studentId === studentId && m.subjectId === subjectId && m.date === date && m.period === period,
      );
      const now = new Date().toISOString();

      if (existingIndex === -1) {
        const newMemo: Memo = {
          id: crypto.randomUUID(),
          studentId,
          subjectId,
          date,
          period,
          text,
          shareStatus,
          createdAt: now,
          updatedAt: now,
        };
        return { ...state, memos: [...state.memos, newMemo] };
      }

      return {
        ...state,
        memos: state.memos.map((m, i) =>
          i === existingIndex ? { ...m, text, shareStatus, updatedAt: now } : m,
        ),
      };
    }

    case "UPDATE_MEMO_SHARE_STATUS": {
      const { memoId, shareStatus } = action.payload;
      const now = new Date().toISOString();
      return {
        ...state,
        memos: state.memos.map((m) => (m.id === memoId ? { ...m, shareStatus, updatedAt: now } : m)),
      };
    }

    case "DELETE_MEMO": {
      const { memoId } = action.payload;
      return { ...state, memos: state.memos.filter((m) => m.id !== memoId) };
    }

    case "SAVE_MANUAL_COMMENT": {
      const { studentId, text, targetLength } = action.payload;
      const existingIndex = state.comments.findIndex((c) => c.studentId === studentId);
      const now = new Date().toISOString();

      if (existingIndex === -1) {
        const newComment: Comment = {
          id: crypto.randomUUID(),
          studentId,
          periodStart: null,
          periodEnd: null,
          targetLength,
          text,
          source: "manual",
          createdAt: now,
          updatedAt: now,
        };
        return { ...state, comments: [...state.comments, newComment] };
      }

      return {
        ...state,
        comments: state.comments.map((c, i) =>
          i === existingIndex ? { ...c, text, targetLength, updatedAt: now } : c,
        ),
      };
    }

    case "DISMISS_BACKUP_REMINDER": {
      const { date } = action.payload;
      return { ...state, backupState: { ...state.backupState, reminderDismissedDate: date } };
    }

    case "RECORD_EXPORT": {
      const { exportedAt } = action.payload;
      return { ...state, backupState: { ...state.backupState, lastExportedAt: exportedAt } };
    }

    case "IMPORT_REPLACE": {
      const { data } = action.payload;
      // apiKey・backupStateはローカル専用のため、インポート内容によらず現在の値を温存する(design.md 4.3節)
      const nextState: AppState = {
        ...data,
        settings: { ...data.settings, apiKey: state.settings.apiKey },
        backupState: state.backupState,
      };
      // インポートは即座に確定させる操作のため、デバウンスをバイパスして同期的にsave()を呼ぶ(design.md 5.1節)。
      // 保存に失敗した場合は状態を確定させず、直前の状態のままロールバックする(design.md 6.2節)
      const result = localStorageRepository.save(nextState);
      if (!result.ok) {
        // 内容はstateと同一だが、あえて新しい参照を返す。同一参照を返すとuseReducerが
        // 再レンダーをバイパスし(Reactのbail-out挙動)、呼び出し元(SettingsPage)が
        // 失敗を検知できなくなるため
        return { ...state };
      }
      return nextState;
    }

    default:
      return state;
  }
}
