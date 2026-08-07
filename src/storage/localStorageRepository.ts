import type { AppState } from "../types/appState";
import { SCHEMA_VERSION, STORAGE_KEY } from "./schema";

export type SaveResult = { ok: true } | { ok: false; error: "quota-exceeded" | "unknown" };

export interface LocalStorageRepository {
  load(): AppState; // キー不在・破損時はデフォルトの空AppStateを返す
  save(state: AppState): SaveResult;
}

export function createEmptyAppState(): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    classGroups: [],
    classNumberWatermarks: {},
    students: [],
    subjects: [],
    timetableSettings: { baseDate: null },
    timetableMasterSlots: [],
    weeklyTimetableOverrides: [],
    memos: [],
    comments: [],
    settings: { aiProvider: null, apiKey: null, model: null },
    backupState: {
      lastExportedAt: null,
      reminderDismissedDate: null,
      yearEndCleanupDoneForFiscalYear: null,
    },
  };
}

function isQuotaExceededError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED")
  );
}

export const localStorageRepository: LocalStorageRepository = {
  load(): AppState {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return createEmptyAppState();
    }
    try {
      return JSON.parse(raw) as AppState;
    } catch {
      return createEmptyAppState();
    }
  },

  save(state: AppState): SaveResult {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return { ok: true };
    } catch (error) {
      if (isQuotaExceededError(error)) {
        return { ok: false, error: "quota-exceeded" };
      }
      return { ok: false, error: "unknown" };
    }
  },
};
