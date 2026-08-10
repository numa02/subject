import type { AppState } from "../types/appState";
import type { Subject } from "../types/entities";
import { SCHEMA_VERSION, STORAGE_KEY } from "./schema";

export type SaveResult = { ok: true } | { ok: false; error: "quota-exceeded" | "unknown" };

export interface LocalStorageRepository {
  load(): AppState; // キー不在・破損時はデフォルトの空AppStateを返す
  save(state: AppState): SaveResult;
}

// MVPでは科目管理画面(追加・編集・削除)を作らないため、固定リストを初期シードする
// (docs/tasks.md T-124c参照。将来的に科目管理UIを追加する場合はここを置き換える)。
// idは固定文字列にする(crypto.randomUUID()にすると、テストでのcreateEmptyAppState()同士の
// toEqual比較や、AppState全体のスナップショットが呼び出しごとに変わってしまうため)
const DEFAULT_SUBJECTS: Subject[] = [
  { id: "subject-japanese", name: "国語", sortOrder: 0 },
  { id: "subject-math", name: "算数", sortOrder: 1 },
  { id: "subject-science", name: "理科", sortOrder: 2 },
  { id: "subject-social-studies", name: "社会", sortOrder: 3 },
  { id: "subject-pe", name: "体育", sortOrder: 4 },
  { id: "subject-music", name: "音楽", sortOrder: 5 },
  { id: "subject-arts-and-crafts", name: "図工", sortOrder: 6 },
  { id: "subject-home-economics", name: "家庭科", sortOrder: 7 },
  { id: "subject-moral-education", name: "道徳", sortOrder: 8 },
  { id: "subject-integrated-studies", name: "総合", sortOrder: 9 },
  { id: "subject-english", name: "英語", sortOrder: 10 },
];

export function createEmptyAppState(): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    classGroups: [],
    classNumberWatermarks: {},
    students: [],
    subjects: DEFAULT_SUBJECTS.map((subject) => ({ ...subject })),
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

// subjects導入(2026-08-10)より前に保存されたAppStateにはsubjectsが存在しない、または
// 空配列のまま保存されている場合がある。その場合のみ固定シードで補完する(classNumberWatermarksの
// 後方互換対応と同じ考え方)。1件でもsubjectsがあれば(ユーザーが既にこの状態で保存を行っていれば)
// 補完しない
function backfillSubjects(state: AppState): AppState {
  if (state.subjects !== undefined && state.subjects.length > 0) {
    return state;
  }
  return { ...state, subjects: DEFAULT_SUBJECTS.map((subject) => ({ ...subject })) };
}

export const localStorageRepository: LocalStorageRepository = {
  load(): AppState {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return createEmptyAppState();
    }
    try {
      return backfillSubjects(JSON.parse(raw) as AppState);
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
