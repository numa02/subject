import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from "react";
import { debounce } from "../storage/debounce";
import { localStorageRepository, type SaveResult } from "../storage/localStorageRepository";
import type { AppState } from "../types/appState";
import type { Action } from "./actions";
import { reducer } from "./reducer";

const SAVE_DEBOUNCE_MS = 500;

// F10のインポート(IMPORT_REPLACE)はreducer内で同期的にsave()を呼ぶため対象外(design.md 5.1節)。
// それ以外の状態変更はここでデバウンスしてlocalStorageへ保存する。
// onResultはF13(保存エラーバナー)向けに保存結果を呼び出し元へ返すための任意コールバック
export function createDebouncedAppStateSaver(
  delayMs: number = SAVE_DEBOUNCE_MS,
  onResult?: (result: SaveResult) => void,
): (state: AppState) => void {
  return debounce((state: AppState) => {
    const result = localStorageRepository.save(state);
    onResult?.(result);
  }, delayMs);
}

interface AppStateContextValue {
  state: AppState;
  dispatch: Dispatch<Action>;
  // 直近のデバウンス保存が失敗した場合の結果。成功時・未保存時はnull(design.md 6章、F13)
  saveError: SaveResult & { ok: false } | null;
}

const AppStateContext = createContext<AppStateContextValue | undefined>(undefined);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => localStorageRepository.load());
  const [saveError, setSaveError] = useState<(SaveResult & { ok: false }) | null>(null);

  const saveRef = useRef<((state: AppState) => void) | null>(null);
  if (saveRef.current === null) {
    saveRef.current = createDebouncedAppStateSaver(SAVE_DEBOUNCE_MS, (result) => {
      setSaveError(result.ok ? null : result);
    });
  }

  const isMountedRef = useRef(false);
  useEffect(() => {
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      return;
    }
    saveRef.current?.(state);
  }, [state]);

  return (
    <AppStateContext.Provider value={{ state, dispatch, saveError }}>{children}</AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const context = useContext(AppStateContext);
  if (context === undefined) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return context;
}
