import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDebouncedAppStateSaver } from "../../../src/state/AppStateContext";
import { createEmptyAppState, localStorageRepository } from "../../../src/storage/localStorageRepository";
import { STORAGE_KEY } from "../../../src/storage/schema";
import { MemoryStorage } from "../../helpers/memoryStorage";

describe("createDebouncedAppStateSaver", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("localStorage", new MemoryStorage());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("does not save immediately when called", () => {
    const save = createDebouncedAppStateSaver(500);

    save(createEmptyAppState());

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("persists the state via localStorageRepository after the debounce delay", () => {
    const save = createDebouncedAppStateSaver(500);
    const state = { ...createEmptyAppState(), schemaVersion: 1 };

    save(state);
    vi.advanceTimersByTime(500);

    expect(localStorageRepository.load()).toEqual(state);
  });

  it("collapses rapid successive state changes into a single save of the latest state", () => {
    const save = createDebouncedAppStateSaver(500);

    save({ ...createEmptyAppState(), classGroups: [] });
    vi.advanceTimersByTime(200);
    const latest = {
      ...createEmptyAppState(),
      classGroups: [
        {
          id: "class-1",
          grade: 1,
          classNumber: 1,
          displayName: "1年1組",
          createdAt: "2026-08-07T00:00:00.000Z",
        },
      ],
    };
    save(latest);
    vi.advanceTimersByTime(500);

    expect(localStorageRepository.load()).toEqual(latest);
  });
});
