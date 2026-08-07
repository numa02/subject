import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createEmptyAppState,
  localStorageRepository,
} from "../../../src/storage/localStorageRepository";
import { STORAGE_KEY } from "../../../src/storage/schema";
import type { AppState } from "../../../src/types/appState";
import { MemoryStorage, QuotaExceededStorage, UnknownFailureStorage } from "../../helpers/memoryStorage";

describe("localStorageRepository", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("load", () => {
    it("returns an empty AppState when the key is absent", () => {
      beforeEachStorage();

      const state = localStorageRepository.load();

      expect(state).toEqual(createEmptyAppState());
    });

    it("returns an empty AppState when the stored value is corrupted JSON", () => {
      const storage = beforeEachStorage();
      storage.setItem(STORAGE_KEY, "{not valid json");

      const state = localStorageRepository.load();

      expect(state).toEqual(createEmptyAppState());
    });

    it("returns the stored state when present and valid", () => {
      const storage = beforeEachStorage();
      const state: AppState = { ...createEmptyAppState(), schemaVersion: 1 };
      storage.setItem(STORAGE_KEY, JSON.stringify(state));

      expect(localStorageRepository.load()).toEqual(state);
    });
  });

  describe("save", () => {
    it("returns ok:true and persists the state on success", () => {
      beforeEachStorage();
      const state = createEmptyAppState();

      const result = localStorageRepository.save(state);

      expect(result).toEqual({ ok: true });
      expect(localStorageRepository.load()).toEqual(state);
    });

    it("returns { ok: false, error: 'quota-exceeded' } when storage quota is exceeded", () => {
      vi.stubGlobal("localStorage", new QuotaExceededStorage());

      const result = localStorageRepository.save(createEmptyAppState());

      expect(result).toEqual({ ok: false, error: "quota-exceeded" });
    });

    it("returns { ok: false, error: 'unknown' } for other storage failures", () => {
      vi.stubGlobal("localStorage", new UnknownFailureStorage());

      const result = localStorageRepository.save(createEmptyAppState());

      expect(result).toEqual({ ok: false, error: "unknown" });
    });
  });
});

function beforeEachStorage(): MemoryStorage {
  const storage = new MemoryStorage();
  vi.stubGlobal("localStorage", storage);
  return storage;
}
