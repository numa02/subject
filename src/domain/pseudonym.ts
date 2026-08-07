import type { ClassGroup, Student } from "../types/entities";

export function buildPseudonymCode(
  grade: number | "特支",
  classNumber: number,
  attendanceNumber: number,
): string {
  const gradePart = grade === "特支" ? "特" : String(grade);
  const classNumberPart = String(classNumber).padStart(2, "0");
  const attendanceNumberPart = String(attendanceNumber).padStart(2, "0");
  return `${gradePart}-${classNumberPart}-${attendanceNumberPart}`;
}

export function resolveStudentByPseudonymCode(
  code: string,
  classGroups: ClassGroup[],
  students: Student[],
): Student | null {
  const parts = code.split("-");
  if (parts.length !== 3) {
    return null;
  }
  const [gradePart, classNumberPart, attendanceNumberPart] = parts;
  const classNumber = Number(classNumberPart);
  const attendanceNumber = Number(attendanceNumberPart);
  if (!Number.isInteger(classNumber) || !Number.isInteger(attendanceNumber)) {
    return null;
  }

  const classGroup = classGroups.find((group) => {
    if (group.classNumber !== classNumber) {
      return false;
    }
    return gradePart === "特" ? group.grade === "特支" : String(group.grade) === gradePart;
  });
  if (!classGroup) {
    return null;
  }

  const student = students.find(
    (s) => s.classGroupId === classGroup.id && s.attendanceNumber === attendanceNumber,
  );
  return student ?? null;
}
