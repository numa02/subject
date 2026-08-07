import { describe, expect, it } from "vitest";
import { deleteMemo, saveMemo, updateMemoShareStatus } from "../../../src/state/actions";
import { reducer } from "../../../src/state/reducer";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";

const basePayload = {
  studentId: "student-1",
  subjectId: "subject-1",
  date: "2026-08-07",
  period: 1 as const,
};

describe("reducer: SAVE_MEMO", () => {
  it("creates a new memo with the given shareStatus (defaults to 'shared' from the caller)", () => {
    const state = createEmptyAppState();

    const next = reducer(state, saveMemo({ ...basePayload, text: "よくがんばっていた", shareStatus: "shared" }));

    expect(next.memos).toHaveLength(1);
    expect(next.memos[0]).toMatchObject({ text: "よくがんばっていた", shareStatus: "shared" });
  });

  it("overwrites the existing memo (keeps a single record) for the same student/subject/date/period", () => {
    let state = createEmptyAppState();
    state = reducer(state, saveMemo({ ...basePayload, text: "1回目", shareStatus: "shared" }));
    const firstId = state.memos[0]?.id;

    state = reducer(state, saveMemo({ ...basePayload, text: "2回目", shareStatus: "private" }));

    expect(state.memos).toHaveLength(1);
    expect(state.memos[0]).toMatchObject({ id: firstId, text: "2回目", shareStatus: "private" });
  });

  it("creates a separate memo when date/period/subject differs", () => {
    let state = createEmptyAppState();
    state = reducer(state, saveMemo({ ...basePayload, text: "1時限目", shareStatus: "shared" }));
    state = reducer(
      state,
      saveMemo({ ...basePayload, period: 2, text: "2時限目", shareStatus: "shared" }),
    );

    expect(state.memos).toHaveLength(2);
  });
});

describe("reducer: UPDATE_MEMO_SHARE_STATUS", () => {
  it("updates only the shareStatus of the targeted memo", () => {
    let state = createEmptyAppState();
    state = reducer(state, saveMemo({ ...basePayload, text: "本文", shareStatus: "shared" }));
    const memoId = state.memos[0]!.id;

    state = reducer(state, updateMemoShareStatus({ memoId, shareStatus: "private" }));

    expect(state.memos[0]).toMatchObject({ text: "本文", shareStatus: "private" });
  });
});

describe("reducer: DELETE_MEMO", () => {
  it("removes the memo from state.memos", () => {
    let state = createEmptyAppState();
    state = reducer(state, saveMemo({ ...basePayload, text: "本文", shareStatus: "shared" }));
    const memoId = state.memos[0]!.id;

    state = reducer(state, deleteMemo({ memoId }));

    expect(state.memos).toHaveLength(0);
  });
});
