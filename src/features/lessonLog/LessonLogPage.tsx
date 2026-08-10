import { format, parseISO } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { DatePicker } from "../../components/DatePicker";
import { EmptyState } from "../../components/EmptyState";
import { Select } from "../../components/Select";
import { Textarea } from "../../components/Textarea";
import { Toggle } from "../../components/Toggle";
import { resolveEffectiveSlot } from "../../domain/timetable";
import { getWeekStartDate } from "../../domain/week";
import { saveMemo } from "../../state/actions";
import { useAppState } from "../../state/AppStateContext";
import type { DayOfWeek, ISODate, Period, ShareStatus } from "../../types/entities";
import styles from "./LessonLogPage.module.css";

const DAY_LABELS: Record<DayOfWeek, string> = { mon: "月", tue: "火", wed: "水", thu: "木", fri: "金" };
const JS_DAY_TO_DAY_OF_WEEK: Record<number, DayOfWeek | undefined> = {
  1: "mon",
  2: "tue",
  3: "wed",
  4: "thu",
  5: "fri",
};
const PERIODS: Period[] = [1, 2, 3, 4, 5, 6];
const SAVED_INDICATOR_MS = 2000;

interface StudentDraft {
  text: string;
  shareStatus: ShareStatus;
}

function todayIsoDate(): ISODate {
  return format(new Date(), "yyyy-MM-dd");
}

export interface LessonLogPageProps {
  // 週次時間割画面のマス編集モーダルからの遷移(screens.md「週次時間割画面」2026-08-10節)で
  // 渡された場合、その日付・時限を初期選択する。渡されなければ当日・1時限目がデフォルト
  initialParams?: { date: ISODate; period: Period };
  // 直前の画面が無い(起動直後で遷移元が無い)場合はundefined。「戻る」操作自体を表示しない
  // (design.md 3.1節、`previousScreen`が単一の直前画面のみを覚える単純な仕組みであることに対応)
  onNavigateBack?: () => void;
  onNavigateToStudentRoster: (classGroupId: string) => void;
  onNavigateToStudentMemoList: (classGroupId: string, studentId: string) => void;
}

// F5(授業記録画面)。日付・時限から時間割を自動解決するため、ヘッダーのクラス切替には依存しない
export function LessonLogPage({
  initialParams,
  onNavigateBack,
  onNavigateToStudentRoster,
  onNavigateToStudentMemoList,
}: LessonLogPageProps) {
  const { state, dispatch } = useAppState();

  const [date, setDate] = useState<ISODate | null>(() => initialParams?.date ?? todayIsoDate());
  const [period, setPeriod] = useState<Period>(() => initialParams?.period ?? 1);
  const [expandedStudentIds, setExpandedStudentIds] = useState<Set<string>>(new Set());
  const [draftByStudentId, setDraftByStudentId] = useState<Record<string, StudentDraft>>({});
  const [justSavedStudentIds, setJustSavedStudentIds] = useState<Set<string>>(new Set());
  const savedTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    setExpandedStudentIds(new Set());
    setDraftByStudentId({});
    setJustSavedStudentIds(new Set());
  }, [date, period]);

  useEffect(() => {
    const timers = savedTimersRef.current;
    return () => {
      for (const timerId of Object.values(timers)) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  const dayOfWeek = date ? JS_DAY_TO_DAY_OF_WEEK[parseISO(date).getDay()] : undefined;
  const resolved =
    date && dayOfWeek
      ? resolveEffectiveSlot({
          weekStartDate: getWeekStartDate(date),
          dayOfWeek,
          period,
          masterSlots: state.timetableMasterSlots,
          overrides: state.weeklyTimetableOverrides,
        })
      : null;

  function toggleRow(studentId: string): void {
    setExpandedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
    setDraftByStudentId((prev) => {
      if (prev[studentId] || !resolved || !date) {
        return prev;
      }
      const existingMemo = state.memos.find(
        (m) =>
          m.studentId === studentId &&
          m.subjectId === resolved.subjectId &&
          m.date === date &&
          m.period === period,
      );
      return {
        ...prev,
        [studentId]: {
          text: existingMemo?.text ?? "",
          shareStatus: existingMemo?.shareStatus ?? "shared",
        },
      };
    });
  }

  function updateDraft(studentId: string, patch: Partial<StudentDraft>): void {
    setDraftByStudentId((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], ...patch },
    }));
  }

  function handleSaveMemo(studentId: string): void {
    const draft = draftByStudentId[studentId];
    if (!draft || !resolved || !date) {
      return;
    }
    dispatch(
      saveMemo({
        studentId,
        subjectId: resolved.subjectId,
        date,
        period,
        text: draft.text,
        shareStatus: draft.shareStatus,
      }),
    );

    setJustSavedStudentIds((prev) => new Set(prev).add(studentId));
    const existingTimer = savedTimersRef.current[studentId];
    if (existingTimer) {
      window.clearTimeout(existingTimer);
    }
    savedTimersRef.current[studentId] = window.setTimeout(() => {
      setJustSavedStudentIds((prev) => {
        const next = new Set(prev);
        next.delete(studentId);
        return next;
      });
    }, SAVED_INDICATOR_MS);
  }

  const subjectName = resolved ? state.subjects.find((s) => s.id === resolved.subjectId)?.name ?? "" : "";
  const className = resolved
    ? state.classGroups.find((c) => c.id === resolved.classGroupId)?.displayName ?? ""
    : "";
  const classStudents = resolved
    ? state.students.filter((s) => s.classGroupId === resolved.classGroupId)
    : [];

  return (
    <div className={styles.page}>
      <div className={styles.selectorBar}>
        <label className={styles.selectorField}>
          <span className={styles.selectorLabel}>日付</span>
          <DatePicker value={date} onChange={setDate} />
        </label>
        <label className={styles.selectorField}>
          <span className={styles.selectorLabel}>時限</span>
          <Select
            value={String(period)}
            options={PERIODS.map((p) => ({ label: `${p}時限目`, value: String(p) }))}
            onChange={(value) => setPeriod(Number(value) as Period)}
          />
        </label>
        {resolved ? (
          <div className={styles.resolvedInfo}>
            <span>
              {dayOfWeek ? DAY_LABELS[dayOfWeek] : ""}曜 {period}時限目
            </span>
            <span className={styles.arrow}>→</span>
            <span className={styles.resolvedSubject}>{subjectName}</span>
            <Badge variant="neutral" label={className} />
          </div>
        ) : null}
      </div>

      <div className={styles.content}>
        {onNavigateBack ? (
          <div className={styles.backButtonRow}>
            <Button variant="text" size="sm" onClick={onNavigateBack}>
              ← 戻る
            </Button>
          </div>
        ) : null}
        <h1 className={styles.title}>授業記録</h1>
        <p className={styles.subtitle}>
          日付と時限を選ぶと、時間割から科目・クラスが自動的に決まります。あらかじめヘッダーでクラスを切り替えておく必要はありません。生徒名をタップすると、メモ入力欄・共有区分・保存ボタンが開きます。
        </p>

        {!resolved ? (
          <EmptyState
            title="この時限に授業は設定されていません"
            description="別の日付・時限を選ぶか、時間割マスタを確認してください"
          />
        ) : classStudents.length === 0 ? (
          <EmptyState
            title={`「${className}」に生徒が登録されていません`}
            description="生徒名簿画面から生徒を一括登録してください"
            action={{
              label: "生徒名簿画面へ",
              onClick: () => onNavigateToStudentRoster(resolved.classGroupId),
            }}
          />
        ) : (
          <ul className={styles.studentList}>
            {classStudents.map((student) => {
              const isExpanded = expandedStudentIds.has(student.id);
              const hasExistingMemo = state.memos.some(
                (m) =>
                  m.studentId === student.id &&
                  m.subjectId === resolved.subjectId &&
                  m.date === date &&
                  m.period === period,
              );
              const draft = draftByStudentId[student.id];
              const isShared = (draft?.shareStatus ?? "shared") === "shared";

              return (
                <li key={student.id} className={styles.studentRow}>
                  <button
                    type="button"
                    className={styles.rowHeader}
                    aria-expanded={isExpanded}
                    onClick={() => toggleRow(student.id)}
                  >
                    <span className={styles.rowHeaderLeft}>
                      <span className={styles.studentName}>{student.name}</span>
                      {hasExistingMemo ? <Badge variant="neutral" label="入力済み" /> : null}
                    </span>
                  </button>

                  {isExpanded && draft ? (
                    <div className={styles.rowBody}>
                      <div className={styles.shareRow}>
                        <Toggle
                          checked={isShared}
                          labelOn="共有する"
                          labelOff="共有しない"
                          onChange={(checked) =>
                            updateDraft(student.id, { shareStatus: checked ? "shared" : "private" })
                          }
                        />
                      </div>
                      <Textarea
                        value={draft.text}
                        rows={3}
                        placeholder="授業の様子をメモ..."
                        onChange={(text) => updateDraft(student.id, { text })}
                      />
                      {isShared ? (
                        <p className={styles.shareWarning}>
                          本文に書いた氏名等の情報はそのままAIへ送信されます
                        </p>
                      ) : null}
                      <div className={styles.rowActions}>
                        <Button variant="primary" onClick={() => handleSaveMemo(student.id)}>
                          保存
                        </Button>
                        {justSavedStudentIds.has(student.id) ? (
                          <span className={styles.savedIndicator}>保存しました</span>
                        ) : null}
                        <Button
                          variant="text"
                          size="sm"
                          onClick={() => onNavigateToStudentMemoList(resolved.classGroupId, student.id)}
                        >
                          この生徒のメモ一覧を見る →
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
