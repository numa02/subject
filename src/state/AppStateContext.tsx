import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from "react";
import { localStorageRepository } from "../storage/localStorageRepository";
import type { AppState } from "../types/appState";
import type { Action } from "./actions";
import { reducer } from "./reducer";

interface AppStateContextValue {
  state: AppState;
  dispatch: Dispatch<Action>;
}

const AppStateContext = createContext<AppStateContextValue | undefined>(undefined);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => localStorageRepository.load());

  return <AppStateContext.Provider value={{ state, dispatch }}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const context = useContext(AppStateContext);
  if (context === undefined) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return context;
}
