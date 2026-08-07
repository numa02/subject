import type { StudentImportRow } from "../domain/csvImport";

// F1: クラス管理
export interface CreateClassGroupAction {
  type: "CREATE_CLASS_GROUP";
  payload: { grade: number | "特支"; displayName: string };
}

// F2: 生徒名簿
export interface ImportStudentsAction {
  type: "IMPORT_STUDENTS";
  payload: { classGroupId: string; rows: StudentImportRow[] };
}

export interface UpdateStudentAction {
  type: "UPDATE_STUDENT";
  payload: { studentId: string; name: string; attendanceNumber: number };
}

export interface DeleteStudentAction {
  type: "DELETE_STUDENT";
  payload: { studentId: string };
}

export type Action = CreateClassGroupAction | ImportStudentsAction | UpdateStudentAction | DeleteStudentAction;

export function createClassGroup(payload: CreateClassGroupAction["payload"]): CreateClassGroupAction {
  return { type: "CREATE_CLASS_GROUP", payload };
}

export function importStudents(payload: ImportStudentsAction["payload"]): ImportStudentsAction {
  return { type: "IMPORT_STUDENTS", payload };
}

export function updateStudent(payload: UpdateStudentAction["payload"]): UpdateStudentAction {
  return { type: "UPDATE_STUDENT", payload };
}

export function deleteStudent(payload: DeleteStudentAction["payload"]): DeleteStudentAction {
  return { type: "DELETE_STUDENT", payload };
}
