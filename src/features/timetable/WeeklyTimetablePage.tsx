import { addDays, addWeeks, format, parseISO, subWeeks } from "date-fns";
import { useState } from "react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { DatePicker } from "../../components/DatePicker";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";
import { Select } from "../../components/Select";
import { Table } from "../../components/Table";
import { resolveEffectiveSlot } from "../../domain/timetable";
import { calculateWeekNumber, formatWeekLabel, getWeekStartDate } from "../../domain/week";
import { saveWeeklyOverride } from "../../state/actions";
import { useAppState } from "../../state/AppStateContext";
import type { DayOfWeek, ISODate, Period } from "../../types/entities";
import styles from "./WeeklyTimetablePage.module.css";

const DAYS: { value: DayOfWeek; label: string }[] = [
  { value: "mon", label: "月" },
  { value: "tue", label: "火" },
  { value: "wed", label: "水" },
  { value: "thu", label: "木" },
  { value: "fri", label: "金" },
];
const PERIODS: Period[] = [1, 2, 3, 4, 5, 6];

interface EditingCell {
  dayOfWeek: DayOfWeek;
  period: Period;
}

export interface WeeklyTimetablePageProps {
  // App.tsxが保持する(画面の再マウントをまたいで表示中の週を覚えておくため。
  // 授業記録画面から「戻る」で本画面に戻った際、直前に見ていた週のまま表示する)
  weekStartDate: ISODate;
  onWeekStartDateChange: (weekStartDate: ISODate) => void;
  onNavigateToTimetableMaster: () => void;
  onNavigateToLessonLog: (date: ISODate, period: Period) => void;
}

// F4(週次時間割画面)。時間割マスタは教員1人につき1つの共通データのため、
// この画面はヘッダーのクラス切替の影響を受けない
export function WeeklyTimetablePage({
  weekStartDate,
  onWeekStartDateChange,
  onNavigateToTimetableMaster,
  onNavigateToLessonLog,
}: WeeklyTimetablePageProps) {
  const { state, dispatch } = useAppState();

  const [jumpDateInput, setJumpDateInput] = useState<ISODate | null>(null);
  const [jumpError, setJumpError] = useState<string | undefined>(undefined);
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [modalSubjectId, setModalSubjectId] = useState("");
  const [modalClassGroupId, setModalClassGroupId] = useState("");

  const baseDate = state.timetableSettings.baseDate;
  if (baseDate === null) {
    return (
      <div className={styles.page}>
        <EmptyState
          title="時間割マスタが未設定です"
          description="週次時間割を表示するには、先に時間割マスタ設定画面で起算日とマスタの時間割を保存してください。"
          action={{ label: "時間割マスタ設定画面へ", onClick: onNavigateToTimetableMaster }}
        />
      </div>
    );
  }

  function goToPreviousWeek(): void {
    onWeekStartDateChange(format(subWeeks(parseISO(weekStartDate), 1), "yyyy-MM-dd"));
  }

  function goToNextWeek(): void {
    onWeekStartDateChange(format(addWeeks(parseISO(weekStartDate), 1), "yyyy-MM-dd"));
  }

  function handleJump(): void {
    if (jumpDateInput === null || jumpDateInput === "") {
      setJumpError("日付を指定してください");
      return;
    }
    setJumpError(undefined);
    onWeekStartDateChange(getWeekStartDate(jumpDateInput));
  }

  function openCellModal(dayOfWeek: DayOfWeek, period: Period): void {
    const effective = resolveEffectiveSlot({
      weekStartDate,
      dayOfWeek,
      period,
      masterSlots: state.timetableMasterSlots,
      overrides: state.weeklyTimetableOverrides,
    });
    setEditingCell({ dayOfWeek, period });
    setModalSubjectId(effective?.subjectId ?? "");
    setModalClassGroupId(effective?.classGroupId ?? "");
  }

  function handleSaveOverride(): void {
    if (!editingCell) return;
    dispatch(
      saveWeeklyOverride({
        weekStartDate,
        dayOfWeek: editingCell.dayOfWeek,
        period: editingCell.period,
        subjectId: modalSubjectId,
        classGroupId: modalClassGroupId,
      }),
    );
    setEditingCell(null);
  }

  const weekNumber = calculateWeekNumber(baseDate, weekStartDate);
  const weekLabel = formatWeekLabel(weekStartDate, weekNumber);

  const editingMasterSlot = editingCell
    ? state.timetableMasterSlots.find(
        (s) => s.dayOfWeek === editingCell.dayOfWeek && s.period === editingCell.period,
      )
    : undefined;
  const editingHasOverride = editingCell
    ? state.weeklyTimetableOverrides.some(
        (o) =>
          o.weekStartDate === weekStartDate &&
          o.dayOfWeek === editingCell.dayOfWeek &&
          o.period === editingCell.period,
      )
    : false;
  const editingDayLabel = editingCell ? DAYS.find((d) => d.value === editingCell.dayOfWeek)?.label : "";
  const editingCellDate = editingCell
    ? format(
        addDays(
          parseISO(weekStartDate),
          DAYS.findIndex((d) => d.value === editingCell.dayOfWeek),
        ),
        "yyyy-MM-dd",
      )
    : null;

  function handleNavigateToLessonLog(): void {
    if (!editingCell || !editingCellDate) return;
    onNavigateToLessonLog(editingCellDate, editingCell.period);
  }

  const rows = PERIODS.map((period) => ({ id: `period-${period}`, period }));
  const columns = [
    {
      key: "period",
      label: "",
      render: (row: Record<string, unknown>) => (
        <span className={styles.periodLabel}>{Number(row.period)}時限目</span>
      ),
    },
    ...DAYS.map((day) => ({
      key: day.value,
      label: day.label,
      render: (row: Record<string, unknown>) => {
        const period = Number(row.period) as Period;
        const masterSlot = state.timetableMasterSlots.find(
          (s) => s.dayOfWeek === day.value && s.period === period,
        );
        if (!masterSlot) {
          return <span className={styles.emptyCell}>—</span>;
        }

        const effective = resolveEffectiveSlot({
          weekStartDate,
          dayOfWeek: day.value,
          period,
          masterSlots: state.timetableMasterSlots,
          overrides: state.weeklyTimetableOverrides,
        });
        const hasOverride = state.weeklyTimetableOverrides.some(
          (o) => o.weekStartDate === weekStartDate && o.dayOfWeek === day.value && o.period === period,
        );
        const subjectName = state.subjects.find((s) => s.id === effective?.subjectId)?.name ?? "";
        const className = state.classGroups.find((c) => c.id === effective?.classGroupId)?.displayName ?? "";

        return (
          <button
            type="button"
            className={styles.cellButton}
            onClick={() => openCellModal(day.value, period)}
          >
            <span className={styles.cellSubject}>{subjectName}</span>
            <span className={styles.cellBadges}>
              <Badge variant="neutral" label={className} />
              {hasOverride ? <Badge variant="info" label="変更あり" /> : null}
            </span>
          </button>
        );
      },
    })),
  ];

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>週次時間割</h1>
      <p className={styles.subtitle}>
        あなたが担当する全クラス分をまとめた今週の時間割です(教科担任制の場合、マスごとにクラスが異なります)。マスを選ぶと、その週・そのマスだけの科目・クラスの変更ができます。時間割マスタ自体や他の週には影響しません。
      </p>

      <div className={styles.selectorBar}>
        <div className={styles.navGroup}>
          <Button variant="secondary" onClick={goToPreviousWeek}>
            前週
          </Button>
          <span className={styles.weekLabel}>{weekLabel}</span>
          <Button variant="secondary" onClick={goToNextWeek}>
            次週
          </Button>
        </div>
        <div className={styles.jumpGroup}>
          <span className={styles.jumpLabel}>週を指定</span>
          <DatePicker value={jumpDateInput} error={jumpError} onChange={setJumpDateInput} />
          <Button variant="secondary" onClick={handleJump}>
            移動
          </Button>
        </div>
      </div>

      <div className={styles.gridWrapper}>
        <Table columns={columns} rows={rows} />
      </div>
      <p className={styles.hint}>タブレット幅では表を横スクロールできます(列は間引かれません)。</p>

      {editingCell ? (
        <Modal
          open
          size="sm"
          title={`${editingDayLabel}曜 ${editingCell.period}時限目のマスを編集`}
          onClose={() => setEditingCell(null)}
        >
          <label className={styles.modalField}>
            <span className={styles.label}>科目</span>
            <Select
              value={modalSubjectId}
              options={state.subjects.map((subject) => ({ label: subject.name, value: subject.id }))}
              onChange={setModalSubjectId}
            />
          </label>
          <label className={styles.modalField}>
            <span className={styles.label}>クラス</span>
            <Select
              value={modalClassGroupId}
              options={state.classGroups.map((classGroup) => ({
                label: classGroup.displayName,
                value: classGroup.id,
              }))}
              onChange={setModalClassGroupId}
            />
          </label>
          <div className={styles.modalLessonLogRow}>
            <Button variant="text" size="sm" onClick={handleNavigateToLessonLog}>
              この授業を記録する →
            </Button>
          </div>
          <div className={styles.modalActions}>
            {editingHasOverride && editingMasterSlot ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setModalSubjectId(editingMasterSlot.subjectId);
                  setModalClassGroupId(editingMasterSlot.classGroupId);
                }}
              >
                マスタの内容に戻す
              </Button>
            ) : null}
            <div className={styles.modalActionsRight}>
              <Button variant="secondary" onClick={() => setEditingCell(null)}>
                キャンセル
              </Button>
              <Button variant="primary" onClick={handleSaveOverride}>
                保存
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
