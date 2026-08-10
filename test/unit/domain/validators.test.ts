import { describe, expect, it } from "vitest";
import { buildExportedData, validateImportFile, validateImportedData } from "../../../src/domain/validators";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";
import type { ExportedData } from "../../../src/types/appState";

function makeValidExportedData(): ExportedData {
  return {
    schemaVersion: 1,
    classGroups: [],
    classNumberWatermarks: {},
    students: [],
    subjects: [],
    timetableSettings: { baseDate: null },
    timetableMasterSlots: [],
    weeklyTimetableOverrides: [],
    memos: [],
    comments: [],
    settings: { aiProvider: null, model: null },
  };
}

describe("validateImportFile", () => {
  it("accepts a file at or under the 20MB limit", () => {
    const file = new File([new Uint8Array(10 * 1024 * 1024)], "export.json");

    expect(validateImportFile(file)).toEqual({ ok: true });
  });

  it("rejects a file larger than 20MB", () => {
    const file = new File([new Uint8Array(20 * 1024 * 1024 + 1)], "export.json");

    expect(validateImportFile(file)).toEqual({ ok: false, reason: "too-large" });
  });
});

describe("validateImportedData", () => {
  it("accepts a well-formed ExportedData object", () => {
    const data = makeValidExportedData();

    const result = validateImportedData(data);

    expect(result).toEqual({ ok: true, data });
  });

  it("rejects non-object input", () => {
    expect(validateImportedData(null).ok).toBe(false);
    expect(validateImportedData("not json").ok).toBe(false);
    expect(validateImportedData([]).ok).toBe(false);
  });

  it("rejects an object missing schemaVersion", () => {
    const { schemaVersion: _schemaVersion, ...rest } = makeValidExportedData();

    const result = validateImportedData(rest);

    expect(result.ok).toBe(false);
  });

  it("rejects an object where a required array field is not an array", () => {
    const data = { ...makeValidExportedData(), classGroups: "not-an-array" };

    const result = validateImportedData(data);

    expect(result.ok).toBe(false);
  });

  it("rejects an invalid settings.aiProvider value", () => {
    const data = { ...makeValidExportedData(), settings: { aiProvider: "not-a-provider", model: null } };

    const result = validateImportedData(data);

    expect(result.ok).toBe(false);
  });

  it("rejects a malformed timetableSettings", () => {
    const data = { ...makeValidExportedData(), timetableSettings: { baseDate: 12345 } };

    const result = validateImportedData(data);

    expect(result.ok).toBe(false);
  });
});

describe("buildExportedData", () => {
  it("excludes apiKey and backupState", () => {
    const state = {
      ...createEmptyAppState(),
      settings: { aiProvider: "openai" as const, apiKey: "sk-secret", model: "gpt-test" },
      backupState: {
        lastExportedAt: "2026-08-01T00:00:00.000Z",
        reminderDismissedDate: "2026-08-06",
        yearEndCleanupDoneForFiscalYear: 2025,
      },
    };

    const exported = buildExportedData(state);

    expect(exported).not.toHaveProperty("backupState");
    expect(exported.settings).toEqual({ aiProvider: "openai", model: "gpt-test" });
    expect(exported).not.toHaveProperty("apiKey");
  });

  it("keeps the rest of the domain data intact", () => {
    const state = createEmptyAppState();

    const exported = buildExportedData(state);

    expect(exported.classGroups).toEqual(state.classGroups);
    expect(exported.classNumberWatermarks).toEqual(state.classNumberWatermarks);
    expect(exported.schemaVersion).toBe(state.schemaVersion);
  });
});
