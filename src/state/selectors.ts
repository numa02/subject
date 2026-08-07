import { shouldShowDailyBackupReminder } from "../domain/backupReminder";
import { resolveEffectiveSlot } from "../domain/timetable";
import type { AppState } from "../types/appState";
import type { DayOfWeek, ISODate, Memo, Period } from "../types/entities";

const DAYS_OF_WEEK: DayOfWeek[] = ["mon", "tue", "wed", "thu", "fri"];
const PERIODS: Period[] = [1, 2, 3, 4, 5, 6];

export interface EffectiveTimetableSlot {
  dayOfWeek: DayOfWeek;
  period: Period;
  subjectId: string;
  classGroupId: string;
}

export function selectEffectiveWeeklyTimetable(
  state: AppState,
  weekStartDate: ISODate,
): EffectiveTimetableSlot[] {
  const result: EffectiveTimetableSlot[] = [];

  for (const dayOfWeek of DAYS_OF_WEEK) {
    for (const period of PERIODS) {
      const resolved = resolveEffectiveSlot({
        weekStartDate,
        dayOfWeek,
        period,
        masterSlots: state.timetableMasterSlots,
        overrides: state.weeklyTimetableOverrides,
      });
      if (resolved !== null) {
        result.push({ dayOfWeek, period, ...resolved });
      }
    }
  }

  return result;
}

function byDateDescending(a: Memo, b: Memo): number {
  if (a.date === b.date) {
    return 0;
  }
  return a.date < b.date ? 1 : -1;
}

export function selectStudentMemosByDate(state: AppState, studentId: string): Memo[] {
  return state.memos.filter((m) => m.studentId === studentId).slice().sort(byDateDescending);
}

export interface StudentMemoSubjectGroup {
  subjectId: string;
  memos: Memo[];
}

export function selectStudentMemosBySubject(state: AppState, studentId: string): StudentMemoSubjectGroup[] {
  const memos = state.memos.filter((m) => m.studentId === studentId);
  const subjectSortOrder = new Map(state.subjects.map((subject) => [subject.id, subject.sortOrder]));

  const grouped = new Map<string, Memo[]>();
  for (const memo of memos) {
    const group = grouped.get(memo.subjectId);
    if (group) {
      group.push(memo);
    } else {
      grouped.set(memo.subjectId, [memo]);
    }
  }

  const groups: StudentMemoSubjectGroup[] = Array.from(grouped.entries()).map(([subjectId, groupMemos]) => ({
    subjectId,
    memos: groupMemos.slice().sort(byDateDescending),
  }));

  groups.sort((a, b) => {
    const orderA = subjectSortOrder.get(a.subjectId) ?? Number.POSITIVE_INFINITY;
    const orderB = subjectSortOrder.get(b.subjectId) ?? Number.POSITIVE_INFINITY;
    return orderA - orderB;
  });

  return groups;
}

function hasAnyRecordedData(state: AppState): boolean {
  return (
    state.classGroups.length > 0 ||
    state.students.length > 0 ||
    state.memos.length > 0 ||
    state.comments.length > 0 ||
    state.timetableMasterSlots.length > 0
  );
}

// F12: バナー表示要否(「本日未エクスポートかつデータが1件以上ある」)。
// featuresはdomain/を直接呼び出さずstate/経由で参照する方針(CLAUDE.md)のため、
// domain/backupReminder.tsの日付判定をここでラップする
export function selectShouldShowBackupReminder(state: AppState, today: ISODate): boolean {
  if (!hasAnyRecordedData(state)) {
    return false;
  }
  return shouldShowDailyBackupReminder({
    today,
    lastExportedAt: state.backupState.lastExportedAt,
    reminderDismissedDate: state.backupState.reminderDismissedDate,
  });
}
