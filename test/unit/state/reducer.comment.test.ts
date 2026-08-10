import { describe, expect, it } from "vitest";
import { saveManualComment } from "../../../src/state/actions";
import { reducer } from "../../../src/state/reducer";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";

describe("reducer: SAVE_MANUAL_COMMENT", () => {
  it("creates a new comment recorded with source 'manual' and null period", () => {
    const state = createEmptyAppState();

    const next = reducer(
      state,
      saveManualComment({ studentId: "student-1", text: "よくがんばりました", targetLength: null }),
    );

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
    state = reducer(state, saveManualComment({ studentId: "student-1", text: "下書き", targetLength: null }));
    const firstId = state.comments[0]?.id;

    state = reducer(state, saveManualComment({ studentId: "student-1", text: "編集後", targetLength: null }));

    expect(state.comments).toHaveLength(1);
    expect(state.comments[0]).toMatchObject({ id: firstId, text: "編集後", source: "manual" });
  });

  it("creates a separate comment for a different student", () => {
    let state = createEmptyAppState();
    state = reducer(
      state,
      saveManualComment({ studentId: "student-1", text: "生徒1の所感", targetLength: null }),
    );
    state = reducer(
      state,
      saveManualComment({ studentId: "student-2", text: "生徒2の所感", targetLength: null }),
    );

    expect(state.comments).toHaveLength(2);
  });

  it("saves the target length when provided", () => {
    const state = createEmptyAppState();

    const next = reducer(
      state,
      saveManualComment({ studentId: "student-1", text: "所感", targetLength: 150 }),
    );

    expect(next.comments[0]).toMatchObject({ targetLength: 150 });
  });

  it("updates the target length on subsequent saves", () => {
    let state = createEmptyAppState();
    state = reducer(
      state,
      saveManualComment({ studentId: "student-1", text: "下書き", targetLength: 100 }),
    );

    state = reducer(
      state,
      saveManualComment({ studentId: "student-1", text: "編集後", targetLength: 200 }),
    );

    expect(state.comments).toHaveLength(1);
    expect(state.comments[0]).toMatchObject({ text: "編集後", targetLength: 200 });
  });
});
