import { describe, expect, it } from "vitest";
import { pruneRedundantOverrides, resolveEffectiveSlot } from "../../../src/domain/timetable";
import type { TimetableMasterSlot, WeeklyTimetableOverride } from "../../../src/types/entities";

function makeMasterSlot(overrides: Partial<TimetableMasterSlot>): TimetableMasterSlot {
  return {
    id: "slot-1",
    dayOfWeek: "mon",
    period: 1,
    subjectId: "subject-master",
    classGroupId: "class-master",
    ...overrides,
  };
}

function makeOverride(overrides: Partial<WeeklyTimetableOverride>): WeeklyTimetableOverride {
  return {
    id: "override-1",
    weekStartDate: "2026-08-03",
    dayOfWeek: "mon",
    period: 1,
    subjectId: null,
    classGroupId: null,
    ...overrides,
  };
}

describe("resolveEffectiveSlot", () => {
  const masterSlots = [makeMasterSlot({})];

  it("falls back to the master slot when there is no override", () => {
    const result = resolveEffectiveSlot({
      weekStartDate: "2026-08-03",
      dayOfWeek: "mon",
      period: 1,
      masterSlots,
      overrides: [],
    });

    expect(result).toEqual({ subjectId: "subject-master", classGroupId: "class-master" });
  });

  it("uses the override's subjectId while falling back to master for classGroupId", () => {
    const overrides = [makeOverride({ subjectId: "subject-override", classGroupId: null })];

    const result = resolveEffectiveSlot({
      weekStartDate: "2026-08-03",
      dayOfWeek: "mon",
      period: 1,
      masterSlots,
      overrides,
    });

    expect(result).toEqual({ subjectId: "subject-override", classGroupId: "class-master" });
  });

  it("uses the override's classGroupId while falling back to master for subjectId", () => {
    const overrides = [makeOverride({ subjectId: null, classGroupId: "class-override" })];

    const result = resolveEffectiveSlot({
      weekStartDate: "2026-08-03",
      dayOfWeek: "mon",
      period: 1,
      masterSlots,
      overrides,
    });

    expect(result).toEqual({ subjectId: "subject-master", classGroupId: "class-override" });
  });

  it("uses both override values when both are set", () => {
    const overrides = [makeOverride({ subjectId: "subject-override", classGroupId: "class-override" })];

    const result = resolveEffectiveSlot({
      weekStartDate: "2026-08-03",
      dayOfWeek: "mon",
      period: 1,
      masterSlots,
      overrides,
    });

    expect(result).toEqual({ subjectId: "subject-override", classGroupId: "class-override" });
  });

  it("returns null when neither an override nor a master slot exists", () => {
    const result = resolveEffectiveSlot({
      weekStartDate: "2026-08-03",
      dayOfWeek: "tue",
      period: 2,
      masterSlots: [],
      overrides: [],
    });

    expect(result).toBeNull();
  });

  it("follows a later change to the master's classGroupId when only the subject is overridden (T-074)", () => {
    const overrides = [makeOverride({ subjectId: "subject-override", classGroupId: null })];

    const beforeMasterEdit = resolveEffectiveSlot({
      weekStartDate: "2026-08-03",
      dayOfWeek: "mon",
      period: 1,
      masterSlots: [makeMasterSlot({ classGroupId: "class-master" })],
      overrides,
    });
    expect(beforeMasterEdit).toEqual({ subjectId: "subject-override", classGroupId: "class-master" });

    const afterMasterEdit = resolveEffectiveSlot({
      weekStartDate: "2026-08-03",
      dayOfWeek: "mon",
      period: 1,
      masterSlots: [makeMasterSlot({ classGroupId: "class-master-updated" })],
      overrides,
    });
    expect(afterMasterEdit).toEqual({
      subjectId: "subject-override",
      classGroupId: "class-master-updated",
    });
  });

  it("ignores overrides for a different week", () => {
    const overrides = [
      makeOverride({ weekStartDate: "2026-08-10", subjectId: "subject-override", classGroupId: null }),
    ];

    const result = resolveEffectiveSlot({
      weekStartDate: "2026-08-03",
      dayOfWeek: "mon",
      period: 1,
      masterSlots,
      overrides,
    });

    expect(result).toEqual({ subjectId: "subject-master", classGroupId: "class-master" });
  });
});

describe("pruneRedundantOverrides", () => {
  it("nulls only the field that matches the current master value", () => {
    const masterSlots = [makeMasterSlot({ subjectId: "subject-master", classGroupId: "class-master" })];
    const overrides = [
      makeOverride({ id: "o1", subjectId: "subject-master", classGroupId: "class-override" }),
    ];

    const result = pruneRedundantOverrides({ masterSlots, overrides });

    expect(result).toEqual([
      expect.objectContaining({ id: "o1", subjectId: null, classGroupId: "class-override" }),
    ]);
  });

  it("removes the override entirely when both fields match the master", () => {
    const masterSlots = [makeMasterSlot({ subjectId: "subject-master", classGroupId: "class-master" })];
    const overrides = [
      makeOverride({ id: "o1", subjectId: "subject-master", classGroupId: "class-master" }),
    ];

    const result = pruneRedundantOverrides({ masterSlots, overrides });

    expect(result).toEqual([]);
  });

  it("keeps fields that still differ from the master", () => {
    const masterSlots = [makeMasterSlot({ subjectId: "subject-master", classGroupId: "class-master" })];
    const overrides = [
      makeOverride({ id: "o1", subjectId: "subject-override", classGroupId: "class-override" }),
    ];

    const result = pruneRedundantOverrides({ masterSlots, overrides });

    expect(result).toEqual([
      expect.objectContaining({ id: "o1", subjectId: "subject-override", classGroupId: "class-override" }),
    ]);
  });
});
