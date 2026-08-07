import { describe, expect, it } from "vitest";
import { buildPseudonymCode, resolveStudentByPseudonymCode } from "../../../src/domain/pseudonym";
import type { ClassGroup, Student } from "../../../src/types/entities";

function makeClassGroup(overrides: Partial<ClassGroup>): ClassGroup {
  return {
    id: "class-1",
    grade: 1,
    classNumber: 1,
    displayName: "1年1組",
    createdAt: "2026-04-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeStudent(overrides: Partial<Student>): Student {
  return {
    id: "student-1",
    classGroupId: "class-1",
    attendanceNumber: 1,
    name: "山田太郎",
    createdAt: "2026-04-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("buildPseudonymCode", () => {
  it("builds a hyphen-separated code with 2-digit zero-padded class/attendance numbers", () => {
    expect(buildPseudonymCode(1, 3, 10)).toBe("1-03-10");
  });

  it("uses '特' as the grade part when grade is '特支'", () => {
    expect(buildPseudonymCode("特支", 4, 7)).toBe("特-04-07");
  });

  it("does not collide across digit boundaries of classNumber/attendanceNumber", () => {
    const codeA = buildPseudonymCode(1, 1, 23);
    const codeB = buildPseudonymCode(1, 10, 3);

    expect(codeA).not.toBe(codeB);
  });
});

describe("resolveStudentByPseudonymCode", () => {
  it("resolves a code back to the correct student", () => {
    const classGroups = [makeClassGroup({ id: "class-1", grade: 1, classNumber: 3 })];
    const target = makeStudent({ id: "student-target", classGroupId: "class-1", attendanceNumber: 10 });
    const students = [
      makeStudent({ id: "student-other", classGroupId: "class-1", attendanceNumber: 1 }),
      target,
    ];

    const resolved = resolveStudentByPseudonymCode("1-03-10", classGroups, students);

    expect(resolved).toEqual(target);
  });

  it("does not collide across digit boundaries of classNumber/attendanceNumber", () => {
    const classGroups = [
      makeClassGroup({ id: "class-a", grade: 1, classNumber: 1 }),
      makeClassGroup({ id: "class-b", grade: 1, classNumber: 10 }),
    ];
    const studentA = makeStudent({ id: "student-a", classGroupId: "class-a", attendanceNumber: 23 });
    const studentB = makeStudent({ id: "student-b", classGroupId: "class-b", attendanceNumber: 3 });
    const students = [studentA, studentB];

    expect(resolveStudentByPseudonymCode(buildPseudonymCode(1, 1, 23), classGroups, students)).toEqual(
      studentA,
    );
    expect(resolveStudentByPseudonymCode(buildPseudonymCode(1, 10, 3), classGroups, students)).toEqual(
      studentB,
    );
  });

  it("resolves a '特' code to a student in a '特支' class group", () => {
    const classGroups = [
      makeClassGroup({ id: "class-normal", grade: 4, classNumber: 4 }),
      makeClassGroup({ id: "class-tokushi", grade: "特支", classNumber: 4 }),
    ];
    const target = makeStudent({ id: "student-tokushi", classGroupId: "class-tokushi", attendanceNumber: 7 });
    const students = [
      makeStudent({ id: "student-normal", classGroupId: "class-normal", attendanceNumber: 7 }),
      target,
    ];

    const resolved = resolveStudentByPseudonymCode("特-04-07", classGroups, students);

    expect(resolved).toEqual(target);
  });

  it("returns null when no class group matches", () => {
    expect(resolveStudentByPseudonymCode("9-99-99", [], [])).toBeNull();
  });

  it("returns null for a malformed code", () => {
    const classGroups = [makeClassGroup({ id: "class-1", grade: 1, classNumber: 3 })];
    const students = [makeStudent({ id: "student-1", classGroupId: "class-1", attendanceNumber: 10 })];

    expect(resolveStudentByPseudonymCode("not-a-code", classGroups, students)).toBeNull();
  });
});
