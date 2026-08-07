import { describe, expect, it } from "vitest";
import { createClassGroup, deleteClassGroup, importStudents } from "../../../src/state/actions";
import { reducer } from "../../../src/state/reducer";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";

describe("reducer: CREATE_CLASS_GROUP", () => {
  it("adds a new class group with classNumber 1 when none exist for that grade", () => {
    const state = createEmptyAppState();

    const next = reducer(state, createClassGroup({ grade: 3, displayName: "3年2組" }));

    expect(next.classGroups).toHaveLength(1);
    expect(next.classGroups[0]).toMatchObject({ grade: 3, classNumber: 1, displayName: "3年2組" });
  });

  it("auto-increments classNumber per grade in creation order", () => {
    let state = createEmptyAppState();
    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年1組" }));
    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年2組" }));
    state = reducer(state, createClassGroup({ grade: 4, displayName: "4年1組" }));

    expect(state.classGroups.map((g) => ({ grade: g.grade, classNumber: g.classNumber }))).toEqual([
      { grade: 3, classNumber: 1 },
      { grade: 3, classNumber: 2 },
      { grade: 4, classNumber: 1 },
    ]);
  });

  it("numbers '特支' class groups independently of regular grade numbering", () => {
    let state = createEmptyAppState();
    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年1組" }));
    state = reducer(state, createClassGroup({ grade: "特支", displayName: "ひまわり組" }));
    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年2組" }));
    state = reducer(state, createClassGroup({ grade: "特支", displayName: "たんぽぽ組" }));

    expect(state.classGroups.map((g) => ({ grade: g.grade, classNumber: g.classNumber }))).toEqual([
      { grade: 3, classNumber: 1 },
      { grade: "特支", classNumber: 1 },
      { grade: 3, classNumber: 2 },
      { grade: "特支", classNumber: 2 },
    ]);
  });

  it("does not mutate the previous state", () => {
    const state = createEmptyAppState();

    const next = reducer(state, createClassGroup({ grade: 1, displayName: "1年1組" }));

    expect(state.classGroups).toHaveLength(0);
    expect(next).not.toBe(state);
  });

  it("does not reuse a deleted (lower-numbered) class group's classNumber for the next class in that grade", () => {
    let state = createEmptyAppState();
    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年1組" }));
    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年2組" }));
    const deletedId = state.classGroups[0].id;
    state = reducer(state, deleteClassGroup({ classGroupId: deletedId }));

    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年3組" }));

    expect(state.classGroups.map((g) => ({ displayName: g.displayName, classNumber: g.classNumber }))).toEqual([
      { displayName: "3年2組", classNumber: 2 },
      { displayName: "3年3組", classNumber: 3 },
    ]);
  });

  it("does not reuse a deleted class group's classNumber even when it was the highest number so far", () => {
    let state = createEmptyAppState();
    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年1組" }));
    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年2組" }));
    // classNumber 2(現存する中で最大)を削除すると、残りの最大値は1になる。
    // 単純に「現存する最大値+1」で採番すると2を再利用してしまうため、それを防げていることを確認する
    const highestNumberedId = state.classGroups[1].id;
    state = reducer(state, deleteClassGroup({ classGroupId: highestNumberedId }));

    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年3組" }));

    expect(state.classGroups.map((g) => ({ displayName: g.displayName, classNumber: g.classNumber }))).toEqual([
      { displayName: "3年1組", classNumber: 1 },
      { displayName: "3年3組", classNumber: 3 },
    ]);
  });
});

describe("reducer: DELETE_CLASS_GROUP", () => {
  it("removes a class group that has no students", () => {
    let state = createEmptyAppState();
    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年1組" }));
    const classGroupId = state.classGroups[0].id;

    const next = reducer(state, deleteClassGroup({ classGroupId }));

    expect(next.classGroups).toHaveLength(0);
  });

  it("is ignored when the class group still has at least one student", () => {
    let state = createEmptyAppState();
    state = reducer(state, createClassGroup({ grade: 3, displayName: "3年1組" }));
    const classGroupId = state.classGroups[0].id;
    state = reducer(
      state,
      importStudents({ classGroupId, rows: [{ attendanceNumber: 1, name: "山田太郎" }] }),
    );

    const next = reducer(state, deleteClassGroup({ classGroupId }));

    expect(next.classGroups).toHaveLength(1);
    expect(next.students).toHaveLength(1);
    expect(next).toBe(state);
  });
});
