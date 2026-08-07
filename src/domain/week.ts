import { differenceInCalendarWeeks, format, parseISO, startOfWeek } from "date-fns";
import type { ISODate } from "../types/entities";

export function getWeekStartDate(referenceDate: ISODate): ISODate {
  const monday = startOfWeek(parseISO(referenceDate), { weekStartsOn: 1 });
  return format(monday, "yyyy-MM-dd");
}

export function calculateWeekNumber(baseDate: ISODate, weekStartDate: ISODate): number {
  const baseWeekStart = startOfWeek(parseISO(baseDate), { weekStartsOn: 1 });
  const targetWeekStart = parseISO(weekStartDate);
  const diffWeeks = differenceInCalendarWeeks(targetWeekStart, baseWeekStart, { weekStartsOn: 1 });
  return diffWeeks + 1;
}

export function formatWeekLabel(weekStartDate: ISODate, weekNumber: number): string {
  const monday = parseISO(weekStartDate);
  return `${format(monday, "M/d")}〜 第${weekNumber}週`;
}
