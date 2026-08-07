import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppStateProvider, useAppState } from "../../../src/state/AppStateContext";
import { createEmptyAppState } from "../../../src/storage/localStorageRepository";
import { STORAGE_KEY } from "../../../src/storage/schema";
import { MemoryStorage } from "../../helpers/memoryStorage";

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
