import Papa from "papaparse";
import type { Student } from "../types/entities";

export interface StudentImportRow {
  attendanceNumber: number;
  name: string;
}

export interface StudentImportError {
  rowNumber: number;
  raw: string;
  reason: "missing-field" | "duplicate-attendance-number";
}

export interface StudentImportResult {
  validRows: StudentImportRow[];
  errors: StudentImportError[];
}

// エラー行一覧に表示する日本語文言(生徒名簿画面 F2)
export function describeStudentImportError(reason: StudentImportError["reason"]): string {
  switch (reason) {
    case "missing-field":
      return "氏名または出席番号が空です";
    case "duplicate-attendance-number":
      return "出席番号が重複しています(選択中のクラス内)";
  }
}

// 列順は「出席番号,氏名」固定、ヘッダー行なし前提(requirements.md未決事項、2026-08-07 決定)
export function parseStudentImport(raw: string, existingStudents: Student[]): StudentImportResult {
  const parsed = Papa.parse<string[]>(raw.trim(), { skipEmptyLines: true });

  const validRows: StudentImportRow[] = [];
  const errors: StudentImportError[] = [];
  const registeredAttendanceNumbers = new Set(existingStudents.map((s) => s.attendanceNumber));
  const importedAttendanceNumbers = new Set<number>();

  parsed.data.forEach((fields, index) => {
    const rowNumber = index + 1;
    const rawLine = fields.join(",");
    const attendanceNumberRaw = (fields[0] ?? "").trim();
    const name = (fields[1] ?? "").trim();

    if (attendanceNumberRaw === "" || name === "") {
      errors.push({ rowNumber, raw: rawLine, reason: "missing-field" });
      return;
    }

    const attendanceNumber = Number(attendanceNumberRaw);
    if (!Number.isInteger(attendanceNumber)) {
      errors.push({ rowNumber, raw: rawLine, reason: "missing-field" });
      return;
    }

    if (
      registeredAttendanceNumbers.has(attendanceNumber) ||
      importedAttendanceNumbers.has(attendanceNumber)
    ) {
      errors.push({ rowNumber, raw: rawLine, reason: "duplicate-attendance-number" });
      return;
    }

    importedAttendanceNumbers.add(attendanceNumber);
    validRows.push({ attendanceNumber, name });
  });

  return { validRows, errors };
}
