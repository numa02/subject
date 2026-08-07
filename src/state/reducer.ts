import type { AppState } from "../types/appState";

export type Action = { type: "__NOOP__" };

export function reducer(state: AppState, _action: Action): AppState {
  return state;
}
