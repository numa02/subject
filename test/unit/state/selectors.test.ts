import { describe, expect, it } from "vitest";
import {
  selectEffectiveWeeklyTimetable,
  selectShouldShowBackupReminder,
  selectStudentMemosByDate,
  selectStudentMemosBySubject,
} from "../../../src/state/selectors";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";
import type { AppState } from "../../../src/types/appState";
import type {
  ClassGroup,
  Memo,
  TimetableMasterSlot,
  WeeklyTimetableOverride,
} from "../../../src/types/entities";

describe("selectEffectiveWeeklyTimetable", () => {
  it("resolves each configured slot from the master, omitting unconfigured slots", () => {
    const masterSlot: TimetableMasterSlot = {
      id: "slot-1",
      dayOfWeek: "mon",
      period: 1,
      subjectId: "subject-1",
      classGroupId: "class-1",
    };
    const state: AppState = { ...createEmptyAppState(), timetableMasterSlots: [masterSlot] };

    const result = selectEffectiveWeeklyTimetable(state, "2026-08-03");

    expect(result).toEqual([
      { dayOfWeek: "mon", period: 1, subjectId: "subject-1", classGroupId: "class-1" },
    ]);
  });

  it("prefers the override for the requested week over the master", () => {
    const masterSlot: TimetableMasterSlot = {
      id: "slot-1",
      dayOfWeek: "mon",
      period: 1,
      subjectId: "subject-master",
      classGroupId: "class-master",
    };
    const override: WeeklyTimetableOverride = {
      id: "override-1",
      weekStartDate: "2026-08-10",
      dayOfWeek: "mon",
      period: 1,
      subjectId: "subject-override",
      classGroupId: null,
    };
    const state: AppState = {
      ...createEmptyAppState(),
      timetableMasterSlots: [masterSlot],
      weeklyTimetableOverrides: [override],
    };

    const overriddenWeek = selectEffectiveWeeklyTimetable(state, "2026-08-10");
    const otherWeek = selectEffectiveWeeklyTimetable(state, "2026-08-03");

    expect(overriddenWeek).toEqual([
      { dayOfWeek: "mon", period: 1, subjectId: "subject-override", classGroupId: "class-master" },
    ]);
    expect(otherWeek).toEqual([
      { dayOfWeek: "mon", period: 1, subjectId: "subject-master", classGroupId: "class-master" },
    ]);
  });
});

function makeMemo(overrides: Partial<Memo>): Memo {
  return {
    id: "memo",
    studentId: "student-1",
    subjectId: "subject-1",
    date: "2026-08-01",
    period: 1,
    text: "",
    shareStatus: "shared",
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-08-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("selectStudentMemosByDate", () => {
  it("filters by student and sorts by date, newest first", () => {
    const memos: Memo[] = [
      makeMemo({ id: "m1", date: "2026-08-01" }),
      makeMemo({ id: "m2", date: "2026-08-05" }),
      makeMemo({ id: "m3", date: "2026-08-03" }),
      makeMemo({ id: "other-student", studentId: "student-2", date: "2026-08-10" }),
    ];
    const state: AppState = { ...createEmptyAppState(), memos };

    const result = selectStudentMemosByDate(state, "student-1");

    expect(result.map((m) => m.id)).toEqual(["m2", "m3", "m1"]);
  });
});

describe("selectStudentMemosBySubject", () => {
  it("groups by subject (ordered by Subject.sortOrder) with each group sorted by date descending", () => {
    const memos: Memo[] = [
      makeMemo({ id: "m1", subjectId: "subject-math", date: "2026-08-01" }),
      makeMemo({ id: "m2", subjectId: "subject-japanese", date: "2026-08-02" }),
      makeMemo({ id: "m3", subjectId: "subject-math", date: "2026-08-05" }),
    ];
    const state: AppState = {
      ...createEmptyAppState(),
      memos,
      subjects: [
        { id: "subject-japanese", name: "国語", sortOrder: 0 },
        { id: "subject-math", name: "算数", sortOrder: 1 },
      ],
    };

    const result = selectStudentMemosBySubject(state, "student-1");

    expect(result).toEqual([
      { subjectId: "subject-japanese", memos: [expect.objectContaining({ id: "m2" })] },
      {
        subjectId: "subject-math",
        memos: [expect.objectContaining({ id: "m3" }), expect.objectContaining({ id: "m1" })],
      },
    ]);
  });
});

describe("selectShouldShowBackupReminder", () => {
  const classGroup: ClassGroup = {
    id: "class-1",
    grade: 1,
    classNumber: 1,
    displayName: "1年1組",
    createdAt: "2026-08-01T00:00:00.000Z",
  };

  it("returns false when there is no recorded data yet, even if never exported", () => {
    const state: AppState = createEmptyAppState();

    expect(selectShouldShowBackupReminder(state, "2026-08-07")).toBe(false);
  });

  it("returns true when data exists and today has not been exported or dismissed", () => {
    const state: AppState = { ...createEmptyAppState(), classGroups: [classGroup] };

    expect(selectShouldShowBackupReminder(state, "2026-08-07")).toBe(true);
  });

  it("returns false when already exported today", () => {
    const state: AppState = {
      ...createEmptyAppState(),
      classGroups: [classGroup],
      backupState: {
        lastExportedAt: "2026-08-07T09:00:00.000Z",
        reminderDismissedDate: null,
        yearEndCleanupDoneForFiscalYear: null,
      },
    };

    expect(selectShouldShowBackupReminder(state, "2026-08-07")).toBe(false);
  });

  it("returns false when the reminder was already dismissed today", () => {
    const state: AppState = {
      ...createEmptyAppState(),
      classGroups: [classGroup],
      backupState: {
        lastExportedAt: null,
        reminderDismissedDate: "2026-08-07",
        yearEndCleanupDoneForFiscalYear: null,
      },
    };

    expect(selectShouldShowBackupReminder(state, "2026-08-07")).toBe(false);
  });
});
