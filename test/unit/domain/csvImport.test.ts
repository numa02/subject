import { describe, expect, it } from "vitest";
import { describeStudentImportError, parseStudentImport } from "../../../src/domain/csvImport";
import type { Student } from "../../../src/types/entities";

function makeStudent(overrides: Partial<Student>): Student {
  return {
    id: "student-1",
    classGroupId: "class-1",
    attendanceNumber: 1,
    name: "既存太郎",
    createdAt: "2026-04-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("parseStudentImport", () => {
  it("parses valid rows as attendanceNumber,name", () => {
    const raw = "1,山田太郎\n2,鈴木花子";

    const result = parseStudentImport(raw, []);

    expect(result.validRows).toEqual([
      { attendanceNumber: 1, name: "山田太郎" },
      { attendanceNumber: 2, name: "鈴木花子" },
    ]);
    expect(result.errors).toEqual([]);
  });

  it("flags a row with a missing name as an error", () => {
    const raw = "1,山田太郎\n2,";

    const result = parseStudentImport(raw, []);

    expect(result.validRows).toEqual([{ attendanceNumber: 1, name: "山田太郎" }]);
    expect(result.errors).toEqual([{ rowNumber: 2, raw: "2,", reason: "missing-field" }]);
  });

  it("flags a row with a missing attendance number as an error", () => {
    const raw = ",山田太郎";

    const result = parseStudentImport(raw, []);

    expect(result.validRows).toEqual([]);
    expect(result.errors).toEqual([{ rowNumber: 1, raw: ",山田太郎", reason: "missing-field" }]);
  });

  it("flags a duplicate attendance number within the imported batch, keeping the first occurrence", () => {
    const raw = "1,山田太郎\n1,山田次郎";

    const result = parseStudentImport(raw, []);

    expect(result.validRows).toEqual([{ attendanceNumber: 1, name: "山田太郎" }]);
    expect(result.errors).toEqual([
      { rowNumber: 2, raw: "1,山田次郎", reason: "duplicate-attendance-number" },
    ]);
  });

  it("flags a row whose attendance number duplicates an already-registered student", () => {
    const existingStudents = [makeStudent({ attendanceNumber: 5 })];
    const raw = "5,新入太郎";

    const result = parseStudentImport(raw, existingStudents);

    expect(result.validRows).toEqual([]);
    expect(result.errors).toEqual([{ rowNumber: 1, raw: "5,新入太郎", reason: "duplicate-attendance-number" }]);
  });

  it("skips blank lines without producing an error", () => {
    const raw = "1,山田太郎\n\n2,鈴木花子\n";

    const result = parseStudentImport(raw, []);

    expect(result.validRows).toHaveLength(2);
    expect(result.errors).toEqual([]);
  });
});

describe("describeStudentImportError", () => {
  it("describes missing-field in Japanese", () => {
    expect(describeStudentImportError("missing-field")).toBe("氏名または出席番号が空です");
  });

  it("describes duplicate-attendance-number in Japanese", () => {
    expect(describeStudentImportError("duplicate-attendance-number")).toBe(
      "出席番号が重複しています(選択中のクラス内)",
    );
  });
});
