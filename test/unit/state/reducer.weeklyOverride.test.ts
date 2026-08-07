import { describe, expect, it } from "vitest";
import { saveWeeklyOverride } from "../../../src/state/actions";
import { reducer } from "../../../src/state/reducer";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";
import type { AppState } from "../../../src/types/appState";
import type { TimetableMasterSlot, WeeklyTimetableOverride } from "../../../src/types/entities";

function stateWithMaster(): AppState {
  const masterSlot: TimetableMasterSlot = {
    id: "slot-1",
    dayOfWeek: "mon",
    period: 1,
    subjectId: "subject-master",
    classGroupId: "class-master",
  };
  return { ...createEmptyAppState(), timetableMasterSlots: [masterSlot] };
}

describe("reducer: SAVE_WEEKLY_OVERRIDE", () => {
  it("creates an override with only the changed field (subject only)", () => {
    const state = stateWithMaster();

    const next = reducer(
      state,
      saveWeeklyOverride({
        weekStartDate: "2026-08-03",
        dayOfWeek: "mon",
        period: 1,
        subjectId: "subject-changed",
        classGroupId: null,
      }),
    );

    expect(next.weeklyTimetableOverrides).toEqual([
      expect.objectContaining({
        weekStartDate: "2026-08-03",
        dayOfWeek: "mon",
        period: 1,
        subjectId: "subject-changed",
        classGroupId: null,
      }),
    ]);
  });

  it("creates an override with only the changed field (classGroup only)", () => {
    const state = stateWithMaster();

    const next = reducer(
      state,
      saveWeeklyOverride({
        weekStartDate: "2026-08-03",
        dayOfWeek: "mon",
        period: 1,
        subjectId: null,
        classGroupId: "class-changed",
      }),
    );

    expect(next.weeklyTimetableOverrides).toEqual([
      expect.objectContaining({ subjectId: null, classGroupId: "class-changed" }),
    ]);
  });

  it("does not affect the master or other weeks", () => {
    const state = stateWithMaster();

    const next = reducer(
      state,
      saveWeeklyOverride({
        weekStartDate: "2026-08-03",
        dayOfWeek: "mon",
        period: 1,
        subjectId: "subject-changed",
        classGroupId: null,
      }),
    );

    expect(next.timetableMasterSlots).toEqual(state.timetableMasterSlots);
    const resolveOtherWeek = next.weeklyTimetableOverrides.find((o) => o.weekStartDate === "2026-08-10");
    expect(resolveOtherWeek).toBeUndefined();
  });

  it("forces a field to null when the payload value matches the current master value (defensive)", () => {
    const state = stateWithMaster();

    const next = reducer(
      state,
      saveWeeklyOverride({
        weekStartDate: "2026-08-03",
        dayOfWeek: "mon",
        period: 1,
        subjectId: "subject-master", // マスタと同じ値をUIが誤って送ってきたケース
        classGroupId: "class-changed",
      }),
    );

    expect(next.weeklyTimetableOverrides).toEqual([
      expect.objectContaining({ subjectId: null, classGroupId: "class-changed" }),
    ]);
  });

  it("does not create an empty override when both fields resolve to null and none existed", () => {
    const state = stateWithMaster();

    const next = reducer(
      state,
      saveWeeklyOverride({
        weekStartDate: "2026-08-03",
        dayOfWeek: "mon",
        period: 1,
        subjectId: null,
        classGroupId: null,
      }),
    );

    expect(next).toEqual(state);
  });

  it("deletes an existing override once both fields resolve to null", () => {
    const existing: WeeklyTimetableOverride = {
      id: "override-1",
      weekStartDate: "2026-08-03",
      dayOfWeek: "mon",
      period: 1,
      subjectId: "subject-changed",
      classGroupId: null,
    };
    const state = { ...stateWithMaster(), weeklyTimetableOverrides: [existing] };

    const next = reducer(
      state,
      saveWeeklyOverride({
        weekStartDate: "2026-08-03",
        dayOfWeek: "mon",
        period: 1,
        subjectId: "subject-master", // マスタと同じ値に戻す = 「マスタの内容に戻す」と同じ結果
        classGroupId: null,
      }),
    );

    expect(next.weeklyTimetableOverrides).toEqual([]);
  });

  it("keeps the field that still differs while nulling the field that now matches the master", () => {
    const existing: WeeklyTimetableOverride = {
      id: "override-1",
      weekStartDate: "2026-08-03",
      dayOfWeek: "mon",
      period: 1,
      subjectId: "subject-changed",
      classGroupId: "class-changed",
    };
    const state = { ...stateWithMaster(), weeklyTimetableOverrides: [existing] };

    const next = reducer(
      state,
      saveWeeklyOverride({
        weekStartDate: "2026-08-03",
        dayOfWeek: "mon",
        period: 1,
        subjectId: "subject-master",
        classGroupId: "class-changed",
      }),
    );

    expect(next.weeklyTimetableOverrides).toEqual([
      expect.objectContaining({ id: "override-1", subjectId: null, classGroupId: "class-changed" }),
    ]);
  });
});
