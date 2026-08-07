import { describe, expect, it } from "vitest";
import { createClassGroup } from "../../../src/state/actions";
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
});
