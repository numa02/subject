import type { DayOfWeek, ISODate, Period, TimetableMasterSlot, WeeklyTimetableOverride } from "../types/entities";

export function resolveEffectiveSlot(params: {
  weekStartDate: ISODate;
  dayOfWeek: DayOfWeek;
  period: Period;
  masterSlots: TimetableMasterSlot[];
  overrides: WeeklyTimetableOverride[];
}): { subjectId: string; classGroupId: string } | null {
  const { weekStartDate, dayOfWeek, period, masterSlots, overrides } = params;

  const masterSlot =
    masterSlots.find((slot) => slot.dayOfWeek === dayOfWeek && slot.period === period) ?? null;
  const override =
    overrides.find(
      (o) => o.weekStartDate === weekStartDate && o.dayOfWeek === dayOfWeek && o.period === period,
    ) ?? null;

  const subjectId = override?.subjectId ?? masterSlot?.subjectId ?? null;
  const classGroupId = override?.classGroupId ?? masterSlot?.classGroupId ?? null;

  if (subjectId === null || classGroupId === null) {
    return null;
  }
  return { subjectId, classGroupId };
}

export function pruneRedundantOverrides(params: {
  masterSlots: TimetableMasterSlot[];
  overrides: WeeklyTimetableOverride[];
}): WeeklyTimetableOverride[] {
  const { masterSlots, overrides } = params;

  return overrides
    .map((override) => {
      const masterSlot = masterSlots.find(
        (slot) => slot.dayOfWeek === override.dayOfWeek && slot.period === override.period,
      );
      const subjectId =
        masterSlot !== undefined && override.subjectId === masterSlot.subjectId ? null : override.subjectId;
      const classGroupId =
        masterSlot !== undefined && override.classGroupId === masterSlot.classGroupId
          ? null
          : override.classGroupId;
      return { ...override, subjectId, classGroupId };
    })
    .filter((override) => override.subjectId !== null || override.classGroupId !== null);
}
