import { describe, expect, it } from "vitest";
import { saveManualComment } from "../../../src/state/actions";
import { reducer } from "../../../src/state/reducer";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";

describe("reducer: SAVE_MANUAL_COMMENT", () => {
  it("creates a new comment recorded with source 'manual' and null period/targetLength", () => {
    const state = createEmptyAppState();

    const next = reducer(state, saveManualComment({ studentId: "student-1", text: "よくがんばりました" }));

    expect(next.comments).toHaveLength(1);
    expect(next.comments[0]).toMatchObject({
      studentId: "student-1",
      text: "よくがんばりました",
      source: "manual",
      periodStart: null,
      periodEnd: null,
      targetLength: null,
    });
  });

  it("overwrites the existing comment for the same student on subsequent saves", () => {
    let state = createEmptyAppState();
    state = reducer(state, saveManualComment({ studentId: "student-1", text: "下書き" }));
    const firstId = state.comments[0]?.id;

    state = reducer(state, saveManualComment({ studentId: "student-1", text: "編集後" }));

    expect(state.comments).toHaveLength(1);
    expect(state.comments[0]).toMatchObject({ id: firstId, text: "編集後", source: "manual" });
  });

  it("creates a separate comment for a different student", () => {
    let state = createEmptyAppState();
    state = reducer(state, saveManualComment({ studentId: "student-1", text: "生徒1の所感" }));
    state = reducer(state, saveManualComment({ studentId: "student-2", text: "生徒2の所感" }));

    expect(state.comments).toHaveLength(2);
  });
});
