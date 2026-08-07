import { pruneRedundantOverrides } from "../domain/timetable";
import type { AppState } from "../types/appState";
import type { ClassGroup, Student, TimetableMasterSlot } from "../types/entities";
import type { Action } from "./actions";

function nextClassNumber(classGroups: ClassGroup[], grade: number | "特支"): number {
  return classGroups.filter((group) => group.grade === grade).length + 1;
}

function isDuplicateAttendanceNumber(
  students: Student[],
  classGroupId: string,
  attendanceNumber: number,
  excludeStudentId?: string,
): boolean {
  return students.some(
    (s) =>
      s.classGroupId === classGroupId &&
      s.attendanceNumber === attendanceNumber &&
      s.id !== excludeStudentId,
  );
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

    case "IMPORT_STUDENTS": {
      const { classGroupId, rows } = action.payload;
      const now = new Date().toISOString();
      const newStudents: Student[] = [];

      for (const row of rows) {
        const alreadyTaken = isDuplicateAttendanceNumber(
          [...state.students, ...newStudents],
          classGroupId,
          row.attendanceNumber,
        );
        if (alreadyTaken) {
          continue;
        }
        newStudents.push({
          id: crypto.randomUUID(),
          classGroupId,
          attendanceNumber: row.attendanceNumber,
          name: row.name,
          createdAt: now,
          updatedAt: now,
        });
      }

      return { ...state, students: [...state.students, ...newStudents] };
    }

    case "UPDATE_STUDENT": {
      const { studentId, name, attendanceNumber } = action.payload;
      const target = state.students.find((s) => s.id === studentId);
      if (!target) {
        return state;
      }
      if (isDuplicateAttendanceNumber(state.students, target.classGroupId, attendanceNumber, studentId)) {
        return state;
      }
      const now = new Date().toISOString();
      return {
        ...state,
        students: state.students.map((s) =>
          s.id === studentId ? { ...s, name, attendanceNumber, updatedAt: now } : s,
        ),
      };
    }

    case "DELETE_STUDENT": {
      const { studentId } = action.payload;
      return { ...state, students: state.students.filter((s) => s.id !== studentId) };
    }

    case "SAVE_TIMETABLE_MASTER": {
      const { slots, baseDate } = action.payload;
      // 起算日が未入力の場合、マスの割当を含めてaction全体を無視する(design.md 6.3節)
      if (baseDate === null || baseDate === "") {
        return state;
      }

      const newMasterSlots: TimetableMasterSlot[] = slots.map((slot) => {
        const existing = state.timetableMasterSlots.find(
          (s) => s.dayOfWeek === slot.dayOfWeek && s.period === slot.period,
        );
        return {
          id: existing?.id ?? crypto.randomUUID(),
          dayOfWeek: slot.dayOfWeek,
          period: slot.period,
          subjectId: slot.subjectId,
          classGroupId: slot.classGroupId,
        };
      });

      const prunedOverrides = pruneRedundantOverrides({
        masterSlots: newMasterSlots,
        overrides: state.weeklyTimetableOverrides,
      });

      return {
        ...state,
        timetableSettings: { baseDate },
        timetableMasterSlots: newMasterSlots,
        weeklyTimetableOverrides: prunedOverrides,
      };
    }

    default:
      return state;
  }
}
