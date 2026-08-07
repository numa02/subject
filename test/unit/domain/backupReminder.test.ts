import { describe, expect, it } from "vitest";
import { shouldShowDailyBackupReminder } from "../../../src/domain/backupReminder";

describe("shouldShowDailyBackupReminder", () => {
  it("returns true when never exported and never dismissed", () => {
    const result = shouldShowDailyBackupReminder({
      today: "2026-08-07",
      lastExportedAt: null,
      reminderDismissedDate: null,
    });

    expect(result).toBe(true);
  });

  it("returns false when already exported today", () => {
    const result = shouldShowDailyBackupReminder({
      today: "2026-08-07",
      lastExportedAt: "2026-08-07T01:23:45.000Z",
      reminderDismissedDate: null,
    });

    expect(result).toBe(false);
  });

  it("returns false when dismissed today, even if not exported today", () => {
    const result = shouldShowDailyBackupReminder({
      today: "2026-08-07",
      lastExportedAt: null,
      reminderDismissedDate: "2026-08-07",
    });

    expect(result).toBe(false);
  });

  it("returns true again once the date changes after being dismissed the previous day", () => {
    const result = shouldShowDailyBackupReminder({
      today: "2026-08-08",
      lastExportedAt: null,
      reminderDismissedDate: "2026-08-07",
    });

    expect(result).toBe(true);
  });

  it("returns true when the last export was on a previous day (not today)", () => {
    const result = shouldShowDailyBackupReminder({
      today: "2026-08-08",
      lastExportedAt: "2026-08-07T01:23:45.000Z",
      reminderDismissedDate: null,
    });

    expect(result).toBe(true);
  });
});
