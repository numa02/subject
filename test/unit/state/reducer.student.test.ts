import { describe, expect, it } from "vitest";
import { deleteStudent, importStudents, updateStudent } from "../../../src/state/actions";
import { reducer } from "../../../src/state/reducer";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";
import type { AppState } from "../../../src/types/appState";
import type { Memo } from "../../../src/types/entities";

function seedStudent(state: AppState, overrides: { id: string; classGroupId: string; attendanceNumber: number }): AppState {
  return {
    ...state,
    students: [
      ...state.students,
      {
        id: overrides.id,
        classGroupId: overrides.classGroupId,
        attendanceNumber: overrides.attendanceNumber,
        name: "既存太郎",
        createdAt: "2026-04-01T00:00:00.000Z",
        updatedAt: "2026-04-01T00:00:00.000Z",
      },
    ],
  };
}

describe("reducer: IMPORT_STUDENTS", () => {
  it("registers all rows when there is no attendanceNumber conflict", () => {
    const state = createEmptyAppState();

    const next = reducer(
      state,
      importStudents({
        classGroupId: "class-1",
        rows: [
          { attendanceNumber: 1, name: "山田太郎" },
          { attendanceNumber: 2, name: "鈴木花子" },
        ],
      }),
    );

    expect(next.students).toHaveLength(2);
    expect(next.students.map((s) => s.attendanceNumber)).toEqual([1, 2]);
  });

  it("skips a row whose attendanceNumber duplicates an already-registered student", () => {
    let state = createEmptyAppState();
    state = seedStudent(state, { id: "existing-1", classGroupId: "class-1", attendanceNumber: 5 });

    const next = reducer(
      state,
      importStudents({ classGroupId: "class-1", rows: [{ attendanceNumber: 5, name: "新入太郎" }] }),
    );

    expect(next.students).toHaveLength(1);
    expect(next.students[0]?.id).toBe("existing-1");
  });

  it("does not treat the same attendanceNumber in a different class as a conflict", () => {
    let state = createEmptyAppState();
    state = seedStudent(state, { id: "existing-1", classGroupId: "class-1", attendanceNumber: 5 });

    const next = reducer(
      state,
      importStudents({ classGroupId: "class-2", rows: [{ attendanceNumber: 5, name: "別クラス太郎" }] }),
    );

    expect(next.students).toHaveLength(2);
  });
});

describe("reducer: UPDATE_STUDENT", () => {
  it("updates name and attendanceNumber when there is no conflict", () => {
    let state = createEmptyAppState();
    state = seedStudent(state, { id: "student-1", classGroupId: "class-1", attendanceNumber: 1 });

    const next = reducer(state, updateStudent({ studentId: "student-1", name: "改名太郎", attendanceNumber: 9 }));

    expect(next.students[0]).toMatchObject({ name: "改名太郎", attendanceNumber: 9 });
  });

  it("allows keeping the student's own attendanceNumber unchanged", () => {
    let state = createEmptyAppState();
    state = seedStudent(state, { id: "student-1", classGroupId: "class-1", attendanceNumber: 1 });

    const next = reducer(state, updateStudent({ studentId: "student-1", name: "改名太郎", attendanceNumber: 1 }));

    expect(next.students[0]).toMatchObject({ name: "改名太郎", attendanceNumber: 1 });
  });

  it("rejects the update (state unchanged) when the new attendanceNumber conflicts with another student", () => {
    let state = createEmptyAppState();
    state = seedStudent(state, { id: "student-1", classGroupId: "class-1", attendanceNumber: 1 });
    state = seedStudent(state, { id: "student-2", classGroupId: "class-1", attendanceNumber: 2 });

    const next = reducer(state, updateStudent({ studentId: "student-1", name: "改名太郎", attendanceNumber: 2 }));

    expect(next).toEqual(state);
  });
});

describe("reducer: DELETE_STUDENT", () => {
  it("removes the student from state.students", () => {
    let state = createEmptyAppState();
    state = seedStudent(state, { id: "student-1", classGroupId: "class-1", attendanceNumber: 1 });

    const next = reducer(state, deleteStudent({ studentId: "student-1" }));

    expect(next.students).toHaveLength(0);
  });

  it("leaves the deleted student's memos unresolvable via student lookup", () => {
    let state = createEmptyAppState();
    state = seedStudent(state, { id: "student-1", classGroupId: "class-1", attendanceNumber: 1 });
    const memo: Memo = {
      id: "memo-1",
      studentId: "student-1",
      subjectId: "subject-1",
      date: "2026-08-07",
      period: 1,
      text: "よくがんばっていた",
      shareStatus: "shared",
      createdAt: "2026-08-07T00:00:00.000Z",
      updatedAt: "2026-08-07T00:00:00.000Z",
    };
    state = { ...state, memos: [memo] };

    const next = reducer(state, deleteStudent({ studentId: "student-1" }));

    // メモ自体は削除しないが、参照先の生徒が存在しないため画面上は解決できなくなる
    expect(next.memos).toEqual([memo]);
    const resolvable = next.memos.filter((m) => next.students.some((s) => s.id === m.studentId));
    expect(resolvable).toEqual([]);
  });
});
