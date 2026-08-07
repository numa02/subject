import { useState } from "react";
import { Header } from "./features/layout/Header";
import { resolveSelectedClassGroupId } from "./features/layout/classSelection";
import { AppStateProvider, useAppState } from "./state/AppStateContext";
import type { ScreenId, ScreenParams } from "./types/screen";

function App() {
  return (
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>
  );
}

function AppShell() {
  const { state } = useAppState();
  const [screen, setScreen] = useState<ScreenId>("weeklyTimetable");
  // screenParamsは各画面(section 5)が実装され次第参照する。現時点ではnavigateTo経由の書き込みのみ
  const [, setScreenParams] = useState<ScreenParams>({});
  const [selectedClassGroupIdRaw, setSelectedClassGroupIdRaw] = useState<string | null>(null);

  const selectedClassGroupId = resolveSelectedClassGroupId(state.classGroups, selectedClassGroupIdRaw);

  function navigateTo<S extends ScreenId>(next: S, params?: ScreenParams[S]): void {
    setScreen(next);
    setScreenParams((prev) => ({ ...prev, [next]: params }));
  }

  // 現時点ではscreenを切り替えても表示する画面本体がまだ無いため未使用。将来この値でメイン領域を出し分ける
  void screen;

  return (
    <>
      <Header
        classGroups={state.classGroups}
        selectedClassGroupId={selectedClassGroupId}
        onSelectClassGroup={setSelectedClassGroupIdRaw}
        onCreateClassGroup={() => navigateTo("classManagement")}
      />
      <main />
    </>
  );
}

export default App;
