import type { AppState, ExportedData } from "../types/appState";

const MAX_IMPORT_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20MB(design.md 4.6節)

// F10: エクスポート用にAppStateを絞り込む(APIキー・backupStateを除外、design.md 4.3節)
export function buildExportedData(state: AppState): ExportedData {
  const { settings, backupState: _backupState, ...rest } = state;
  return { ...rest, settings: { aiProvider: settings.aiProvider, model: settings.model } };
}

export function validateImportFile(file: File): { ok: true } | { ok: false; reason: "too-large" } {
  if (file.size > MAX_IMPORT_FILE_SIZE_BYTES) {
    return { ok: false, reason: "too-large" };
  }
  return { ok: true };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const REQUIRED_ARRAY_FIELDS = [
  "classGroups",
  "students",
  "subjects",
  "timetableMasterSlots",
  "weeklyTimetableOverrides",
  "memos",
  "comments",
] as const;

const VALID_AI_PROVIDERS = ["openai", "anthropic", "gemini", null];

export function validateImportedData(
  json: unknown,
): { ok: true; data: ExportedData } | { ok: false; reason: string } {
  if (!isPlainObject(json)) {
    return { ok: false, reason: "データがオブジェクト形式ではありません" };
  }

  if (typeof json.schemaVersion !== "number") {
    return { ok: false, reason: "schemaVersionが不正です" };
  }

  for (const field of REQUIRED_ARRAY_FIELDS) {
    if (!Array.isArray(json[field])) {
      return { ok: false, reason: `${field}が配列ではありません` };
    }
  }

  const timetableSettings = json.timetableSettings;
  if (
    !isPlainObject(timetableSettings) ||
    (timetableSettings.baseDate !== null && typeof timetableSettings.baseDate !== "string")
  ) {
    return { ok: false, reason: "timetableSettingsが不正です" };
  }

  const settings = json.settings;
  if (!isPlainObject(settings)) {
    return { ok: false, reason: "settingsが不正です" };
  }
  if (!VALID_AI_PROVIDERS.includes(settings.aiProvider as string | null)) {
    return { ok: false, reason: "settings.aiProviderが不正です" };
  }
  if (settings.model !== null && typeof settings.model !== "string") {
    return { ok: false, reason: "settings.modelが不正です" };
  }

  return { ok: true, data: json as unknown as ExportedData };
}
