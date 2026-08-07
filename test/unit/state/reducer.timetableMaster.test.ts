import { describe, expect, it } from "vitest";
import { saveTimetableMaster } from "../../../src/state/actions";
import { reducer } from "../../../src/state/reducer";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";
import type { AppState } from "../../../src/types/appState";
import type { WeeklyTimetableOverride } from "../../../src/types/entities";

describe("reducer: SAVE_TIMETABLE_MASTER", () => {
  it("ignores the entire action when baseDate is null", () => {
    const state = createEmptyAppState();

    const next = reducer(
      state,
      saveTimetableMaster({
        slots: [{ dayOfWeek: "mon", period: 1, subjectId: "subject-1", classGroupId: "class-1" }],
        baseDate: null,
      }),
    );

    expect(next).toEqual(state);
  });

  it("ignores the entire action when baseDate is an empty string", () => {
    const state = createEmptyAppState();

    const next = reducer(
      state,
      saveTimetableMaster({
        slots: [{ dayOfWeek: "mon", period: 1, subjectId: "subject-1", classGroupId: "class-1" }],
        baseDate: "",
      }),
    );

    expect(next).toEqual(state);
  });

  it("saves baseDate and per-slot subject/classGroup together", () => {
    const state = createEmptyAppState();

    const next = reducer(
      state,
      saveTimetableMaster({
        slots: [
          { dayOfWeek: "mon", period: 1, subjectId: "subject-1", classGroupId: "class-1" },
          { dayOfWeek: "mon", period: 2, subjectId: "subject-2", classGroupId: "class-2" },
        ],
        baseDate: "2026-08-03",
      }),
    );

    expect(next.timetableSettings).toEqual({ baseDate: "2026-08-03" });
    expect(next.timetableMasterSlots).toHaveLength(2);
    expect(next.timetableMasterSlots[1]).toMatchObject({
      dayOfWeek: "mon",
      period: 2,
      subjectId: "subject-2",
      classGroupId: "class-2",
    });
  });

  it("prunes weekly overrides that now match the newly saved master (field-by-field)", () => {
    let state: AppState = createEmptyAppState();
    const override: WeeklyTimetableOverride = {
      id: "override-1",
      weekStartDate: "2026-08-03",
      dayOfWeek: "mon",
      period: 1,
      subjectId: "subject-new", // マスタの新しい値と一致する予定
      classGroupId: "class-override", // マスタの新しい値とは異なる
    };
    state = { ...state, weeklyTimetableOverrides: [override] };

    const next = reducer(
      state,
      saveTimetableMaster({
        slots: [{ dayOfWeek: "mon", period: 1, subjectId: "subject-new", classGroupId: "class-master" }],
        baseDate: "2026-08-03",
      }),
    );

    expect(next.weeklyTimetableOverrides).toEqual([
      expect.objectContaining({ id: "override-1", subjectId: null, classGroupId: "class-override" }),
    ]);
  });

  it("removes a weekly override entirely once both fields match the new master", () => {
    let state: AppState = createEmptyAppState();
    const override: WeeklyTimetableOverride = {
      id: "override-1",
      weekStartDate: "2026-08-03",
      dayOfWeek: "mon",
      period: 1,
      subjectId: "subject-new",
      classGroupId: "class-new",
    };
    state = { ...state, weeklyTimetableOverrides: [override] };

    const next = reducer(
      state,
      saveTimetableMaster({
        slots: [{ dayOfWeek: "mon", period: 1, subjectId: "subject-new", classGroupId: "class-new" }],
        baseDate: "2026-08-03",
      }),
    );

    expect(next.weeklyTimetableOverrides).toEqual([]);
  });
});
