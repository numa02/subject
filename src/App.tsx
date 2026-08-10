import { useState } from "react";
import { format } from "date-fns";
import styles from "./App.module.css";
import { getWeekStartDate } from "./domain/week";
import { ClassManagementPage } from "./features/classes/ClassManagementPage";
import { StudentRosterPage } from "./features/classes/StudentRosterPage";
import { CommentGenerationPage } from "./features/comments/CommentGenerationPage";
import { Header } from "./features/layout/Header";
import { ReminderBanner } from "./features/layout/ReminderBanner";
import { SaveErrorBanner } from "./features/layout/SaveErrorBanner";
import { resolveSelectedClassGroupId } from "./features/layout/classSelection";
import { LessonLogPage } from "./features/lessonLog/LessonLogPage";
import { SettingsPage } from "./features/settings/SettingsPage";
import { StudentMemoListPage } from "./features/studentMemos/StudentMemoListPage";
import { TimetableMasterPage } from "./features/timetable/TimetableMasterPage";
import { WeeklyTimetablePage } from "./features/timetable/WeeklyTimetablePage";
import { dismissBackupReminder } from "./state/actions";
import { AppStateProvider, useAppState } from "./state/AppStateContext";
import { selectShouldShowBackupReminder } from "./state/selectors";
import type { ScreenId, ScreenParams } from "./types/screen";

function App() {
  return (
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>
  );
}

function AppShell() {
  const { state, dispatch, saveError } = useAppState();
  const [screen, setScreen] = useState<ScreenId>("weeklyTimetable");
  const [screenParams, setScreenParams] = useState<ScreenParams>({});
  // design.md 3.1節: 直前の1画面のみを覚える単純な仕組み(複数階層の履歴は持たない)
  const [previousScreen, setPreviousScreen] = useState<ScreenId | null>(null);
  const [selectedClassGroupIdRaw, setSelectedClassGroupIdRaw] = useState<string | null>(null);
  // 週次時間割画面の表示中の週。画面コンポーネント自体はscreenの切替で毎回アンマウントされるため、
  // ここで保持しないと授業記録画面から「戻る」で戻った際に今週にリセットされてしまう
  const [weeklyTimetableWeekStartDate, setWeeklyTimetableWeekStartDate] = useState(() =>
    getWeekStartDate(format(new Date(), "yyyy-MM-dd")),
  );

  const selectedClassGroupId = resolveSelectedClassGroupId(state.classGroups, selectedClassGroupIdRaw);

  function navigateTo<S extends ScreenId>(next: S, params?: ScreenParams[S]): void {
    setPreviousScreen(screen);
    setScreen(next);
    setScreenParams((prev) => ({ ...prev, [next]: params }));
  }

  // 生徒別メモ一覧画面内のクラス選択はヘッダーと双方向同期する(screens.md「生徒別メモ一覧画面」)ため、
  // 生徒名簿画面・授業記録画面からの遷移時にも選択中クラスを合わせて切り替えておく
  function navigateToStudentMemoList(classGroupId: string, studentId: string): void {
    setSelectedClassGroupIdRaw(classGroupId);
    navigateTo("studentMemoList", { classGroupId, studentId });
  }

  // 「生徒が登録されていません」空状態からの遷移時、対象クラスを選択中クラスに合わせておく
  function navigateToStudentRoster(classGroupId: string): void {
    setSelectedClassGroupIdRaw(classGroupId);
    navigateTo("studentRoster");
  }

  // design.mdの方針: バナー表示判定はレンダーのたびに再計算するのみで、
  // ポーリングやvisibilitychange監視での日付またぎ検知は行わない(3章)
  const today = format(new Date(), "yyyy-MM-dd");
  const showReminder = selectShouldShowBackupReminder(state, today);

  return (
    <>
      <Header
        classGroups={state.classGroups}
        selectedClassGroupId={selectedClassGroupId}
        currentScreen={screen}
        onSelectClassGroup={setSelectedClassGroupIdRaw}
        onCreateClassGroup={() => navigateTo("classManagement")}
        onNavigate={navigateTo}
      />
      <div className={styles.banners}>
        {/* screens.md: 両方表示される場合は保存エラー(F13)を優先表示する */}
        <SaveErrorBanner errorCode={saveError?.error ?? null} onGoToBackup={() => navigateTo("settings")} />
        <ReminderBanner
          visible={showReminder}
          onDismiss={() => dispatch(dismissBackupReminder({ date: today }))}
          onBackupNow={() => navigateTo("settings")}
        />
      </div>
      {/* 各画面はここに実装され次第切り替わる(section 5) */}
      <main>
        {screen === "weeklyTimetable" ? (
          <WeeklyTimetablePage
            weekStartDate={weeklyTimetableWeekStartDate}
            onWeekStartDateChange={setWeeklyTimetableWeekStartDate}
            onNavigateToTimetableMaster={() => navigateTo("timetableMaster")}
            onNavigateToLessonLog={(date, period) => navigateTo("lessonLog", { date, period })}
          />
        ) : null}
        {screen === "timetableMaster" ? <TimetableMasterPage /> : null}
        {screen === "lessonLog" ? (
          <LessonLogPage
            initialParams={screenParams.lessonLog}
            onNavigateBack={previousScreen ? () => navigateTo(previousScreen) : undefined}
            onNavigateToStudentRoster={navigateToStudentRoster}
            onNavigateToStudentMemoList={navigateToStudentMemoList}
          />
        ) : null}
        {screen === "classManagement" ? <ClassManagementPage /> : null}
        {screen === "studentRoster" ? (
          <StudentRosterPage
            selectedClassGroupId={selectedClassGroupId}
            onSelectClassGroup={setSelectedClassGroupIdRaw}
            onNavigateToStudentMemoList={navigateToStudentMemoList}
          />
        ) : null}
        {screen === "studentMemoList" ? (
          <StudentMemoListPage
            selectedClassGroupId={selectedClassGroupId}
            onSelectClassGroup={setSelectedClassGroupIdRaw}
            initialParams={screenParams.studentMemoList}
            onNavigateBack={previousScreen ? () => navigateTo(previousScreen) : undefined}
            onNavigateToStudentRoster={navigateToStudentRoster}
          />
        ) : null}
        {screen === "commentGeneration" ? (
          <CommentGenerationPage
            selectedClassGroupId={selectedClassGroupId}
            onSelectClassGroup={setSelectedClassGroupIdRaw}
            onNavigateToStudentRoster={navigateToStudentRoster}
          />
        ) : null}
        {screen === "settings" ? <SettingsPage /> : null}
      </main>
    </>
  );
}

export default App;
