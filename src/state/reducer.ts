import type { AppState } from "../types/appState";
import type { ClassGroup } from "../types/entities";
import type { Action } from "./actions";

function nextClassNumber(classGroups: ClassGroup[], grade: number | "特支"): number {
  return classGroups.filter((group) => group.grade === grade).length + 1;
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "CREATE_CLASS_GROUP": {
      const { grade, displayName } = action.payload;
      const newClassGroup: ClassGroup = {
        id: crypto.randomUUID(),
        grade,
        classNumber: nextClassNumber(state.classGroups, grade),
        displayName,
        createdAt: new Date().toISOString(),
      };
      return { ...state, classGroups: [...state.classGroups, newClassGroup] };
    }

    default:
      return state;
  }
}
