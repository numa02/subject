import { afterEach, describe, expect, it, vi } from "vitest";
import { importReplace } from "../../../src/state/actions";
import { reducer } from "../../../src/state/reducer";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";
import type { AppState, ExportedData } from "../../../src/types/appState";
import type { ClassGroup } from "../../../src/types/entities";
import { MemoryStorage, QuotaExceededStorage } from "../../helpers/memoryStorage";

function makeImportedData(): ExportedData {
  const classGroup: ClassGroup = {
    id: "imported-class-1",
    grade: 5,
    classNumber: 1,
    displayName: "5年1組(インポート後)",
    createdAt: "2026-01-01T00:00:00.000Z",
  };
  return {
    schemaVersion: 1,
    classGroups: [classGroup],
    classNumberWatermarks: { "5": 1 },
    students: [],
    subjects: [],
    timetableSettings: { baseDate: "2026-04-06" },
    timetableMasterSlots: [],
    weeklyTimetableOverrides: [],
    memos: [],
    comments: [],
    settings: { aiProvider: "openai", model: "gpt-test" },
  };
}

function currentStateWithLocalOnlyFields(): AppState {
  const state = createEmptyAppState();
  return {
    ...state,
    settings: { aiProvider: "anthropic", apiKey: "sk-existing-secret", model: "claude-test" },
    backupState: {
      lastExportedAt: "2026-08-01T00:00:00.000Z",
      reminderDismissedDate: "2026-08-06",
      yearEndCleanupDoneForFiscalYear: 2025,
    },
  };
}

describe("reducer: IMPORT_REPLACE", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("replaces domain data while preserving the current apiKey and backupState", () => {
    vi.stubGlobal("localStorage", new MemoryStorage());
    const state = currentStateWithLocalOnlyFields();
    const imported = makeImportedData();

    const next = reducer(state, importReplace({ data: imported }));

    expect(next.classGroups).toEqual(imported.classGroups);
    expect(next.timetableSettings).toEqual(imported.timetableSettings);
    expect(next.settings).toEqual({
      aiProvider: "openai",
      model: "gpt-test",
      apiKey: "sk-existing-secret", // 温存される
    });
    expect(next.backupState).toEqual(state.backupState); // 温存される
  });

  it("persists the merged state via localStorageRepository.save", () => {
    const storage = new MemoryStorage();
    vi.stubGlobal("localStorage", storage);
    const state = currentStateWithLocalOnlyFields();
    const imported = makeImportedData();

    const next = reducer(state, importReplace({ data: imported }));

    expect(storage.getItem("kyoshitsu-note:v1")).toBe(JSON.stringify(next));
  });

  it("rolls back to the previous state without applying changes when save fails", () => {
    vi.stubGlobal("localStorage", new QuotaExceededStorage());
    const state = currentStateWithLocalOnlyFields();
    const imported = makeImportedData();

    const next = reducer(state, importReplace({ data: imported }));

    expect(next).toEqual(state);
  });

  it("returns a new object reference when save fails, even though content is unchanged", () => {
    // useReducerはreducerが同一参照を返すと再レンダーをバイパスするため(Reactのbail-out挙動)、
    // 呼び出し元が失敗を検知できるよう、内容は同一でもあえて新しい参照を返す必要がある
    vi.stubGlobal("localStorage", new QuotaExceededStorage());
    const state = currentStateWithLocalOnlyFields();
    const imported = makeImportedData();

    const next = reducer(state, importReplace({ data: imported }));

    expect(next).not.toBe(state);
    expect(next.classGroups).toBe(state.classGroups);
  });
});
