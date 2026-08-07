import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppStateProvider, useAppState } from "../../../src/state/AppStateContext";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";
import { STORAGE_KEY } from "../../../src/storage/schema";

class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) ?? null) : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

function Probe() {
  const { state } = useAppState();
  return <div data-testid="schema-version">{state.schemaVersion}</div>;
}

describe("AppStateProvider", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders children with an empty AppState as the initial state when localStorage is empty", () => {
    vi.stubGlobal("localStorage", new MemoryStorage());

    const html = renderToStaticMarkup(
      <AppStateProvider>
        <Probe />
      </AppStateProvider>,
    );

    expect(html).toContain(String(createEmptyAppState().schemaVersion));
  });

  it("reflects the state returned by load() as the initial state", () => {
    const storage = new MemoryStorage();
    const stored = { ...createEmptyAppState(), schemaVersion: 42 };
    storage.setItem(STORAGE_KEY, JSON.stringify(stored));
    vi.stubGlobal("localStorage", storage);

    const html = renderToStaticMarkup(
      <AppStateProvider>
        <Probe />
      </AppStateProvider>,
    );

    expect(html).toContain("42");
  });
});
