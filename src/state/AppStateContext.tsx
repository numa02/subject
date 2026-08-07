import { createContext, useContext, useEffect, useReducer, useRef, type Dispatch, type ReactNode } from "react";
import { debounce } from "../storage/debounce";
import { localStorageRepository } from "../storage/localStorageRepository";
import type { AppState } from "../types/appState";
import type { Action } from "./actions";
import { reducer } from "./reducer";

const SAVE_DEBOUNCE_MS = 500;

// F10のインポート(IMPORT_REPLACE)はreducer内で同期的にsave()を呼ぶため対象外(design.md 5.1節)。
// それ以外の状態変更はここでデバウンスしてlocalStorageへ保存する
export function createDebouncedAppStateSaver(delayMs: number = SAVE_DEBOUNCE_MS): (state: AppState) => void {
  return debounce((state: AppState) => {
    localStorageRepository.save(state);
  }, delayMs);
}

interface AppStateContextValue {
  state: AppState;
  dispatch: Dispatch<Action>;
}

const AppStateContext = createContext<AppStateContextValue | undefined>(undefined);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => localStorageRepository.load());

  const saveRef = useRef<((state: AppState) => void) | null>(null);
  if (saveRef.current === null) {
    saveRef.current = createDebouncedAppStateSaver();
  }

  const isMountedRef = useRef(false);
  useEffect(() => {
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      return;
    }
    saveRef.current?.(state);
  }, [state]);

  return <AppStateContext.Provider value={{ state, dispatch }}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const context = useContext(AppStateContext);
  if (context === undefined) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return context;
}
