import { describe, expect, it } from "vitest";
import { calculateWeekNumber, formatWeekLabel, getWeekStartDate } from "../../../src/domain/week";

describe("getWeekStartDate", () => {
  it("returns the Monday of the week containing the reference date", () => {
    // 2026-08-07 is a Friday
    expect(getWeekStartDate("2026-08-07")).toBe("2026-08-03");
  });

  it("returns the same date when the reference date is already a Monday", () => {
    expect(getWeekStartDate("2026-08-03")).toBe("2026-08-03");
  });
});

describe("calculateWeekNumber", () => {
  it("treats the week containing the base date as week 1", () => {
    expect(calculateWeekNumber("2026-08-03", "2026-08-03")).toBe(1);
  });

  it("treats the week containing the base date as week 1 even when baseDate is not itself a Monday", () => {
    // baseDate 2026-08-05 (Wed) belongs to the week starting 2026-08-03
    expect(calculateWeekNumber("2026-08-05", "2026-08-03")).toBe(1);
  });

  it("increments week numbers for subsequent weeks", () => {
    expect(calculateWeekNumber("2026-08-03", "2026-08-10")).toBe(2);
    expect(calculateWeekNumber("2026-08-03", "2026-08-17")).toBe(3);
  });

  it("calculates correctly across a year boundary", () => {
    // base week starts 2026-12-28 (Mon); target week starts 2027-01-04 -> +1 week -> week 2
    expect(calculateWeekNumber("2026-12-28", "2027-01-04")).toBe(2);
  });

  it("calculates correctly across a leap year boundary (Feb 29)", () => {
    // 2024 is a leap year. Base week starts 2024-02-26 (Mon); target week starts 2024-03-04 (Mon), one week later
    expect(calculateWeekNumber("2024-02-26", "2024-03-04")).toBe(2);
  });

  it("returns a number <= 0 for a week before the base date's week", () => {
    expect(calculateWeekNumber("2026-08-10", "2026-08-03")).toBe(0);
    expect(calculateWeekNumber("2026-08-17", "2026-08-03")).toBe(-1);
  });
});

describe("formatWeekLabel", () => {
  it("formats as 'M/d〜 第N週'", () => {
    expect(formatWeekLabel("2026-08-03", 1)).toBe("8/3〜 第1週");
  });
});
