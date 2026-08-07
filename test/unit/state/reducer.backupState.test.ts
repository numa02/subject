import { describe, expect, it } from "vitest";
import { dismissBackupReminder, recordExport } from "../../../src/state/actions";
import { reducer } from "../../../src/state/reducer";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";

describe("reducer: DISMISS_BACKUP_REMINDER", () => {
  it("records the dismissal date without affecting other backupState fields", () => {
    const state = createEmptyAppState();

    const next = reducer(state, dismissBackupReminder({ date: "2026-08-07" }));

    expect(next.backupState).toEqual({
      lastExportedAt: null,
      reminderDismissedDate: "2026-08-07",
      yearEndCleanupDoneForFiscalYear: null,
    });
  });
});

describe("reducer: RECORD_EXPORT", () => {
  it("records the export timestamp without affecting other backupState fields", () => {
    const state = createEmptyAppState();

    const next = reducer(state, recordExport({ exportedAt: "2026-08-07T01:23:45.000Z" }));

    expect(next.backupState).toEqual({
      lastExportedAt: "2026-08-07T01:23:45.000Z",
      reminderDismissedDate: null,
      yearEndCleanupDoneForFiscalYear: null,
    });
  });
});
