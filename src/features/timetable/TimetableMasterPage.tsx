import { useState } from "react";
import { Button } from "../../components/Button";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { DatePicker } from "../../components/DatePicker";
import { Select } from "../../components/Select";
import { Table } from "../../components/Table";
import { Toggle } from "../../components/Toggle";
import { saveTimetableMaster } from "../../state/actions";
import { useAppState } from "../../state/AppStateContext";
import type { DayOfWeek, ISODate, Period } from "../../types/entities";
import { resolveBulkClassGroupId } from "./timetableMasterHelpers";
import styles from "./TimetableMasterPage.module.css";

const DAYS: { value: DayOfWeek; label: string }[] = [
  { value: "mon", label: "月" },
  { value: "tue", label: "火" },
  { value: "wed", label: "水" },
  { value: "thu", label: "木" },
  { value: "fri", label: "金" },
];
const PERIODS: Period[] = [1, 2, 3, 4, 5, 6];

interface CellValue {
  subjectId: string;
  classGroupId: string;
}

type CellMap = Record<string, CellValue>;

function cellKey(day: DayOfWeek, period: Period): string {
  return `${day}_${period}`;
}

function buildInitialCells(masterSlots: { dayOfWeek: DayOfWeek; period: Period; subjectId: string; classGroupId: string }[]): CellMap {
  const cells: CellMap = {};
  for (const day of DAYS) {
    for (const period of PERIODS) {
      const existing = masterSlots.find((s) => s.dayOfWeek === day.value && s.period === period);
      cells[cellKey(day.value, period)] = {
        subjectId: existing?.subjectId ?? "",
        classGroupId: existing?.classGroupId ?? "",
      };
    }
  }
  return cells;
}

function applyClassGroupIdToAllCells(cells: CellMap, classGroupId: string): CellMap {
  const next: CellMap = {};
  for (const key of Object.keys(cells)) {
    next[key] = { ...cells[key], classGroupId };
  }
  return next;
}

// F3(時間割マスタ設定画面)。教科担任制を考慮し、クラスに紐づかない教員1人につき1つのデータを扱う
export function TimetableMasterPage() {
  const { state, dispatch } = useAppState();

  const [baseDate, setBaseDate] = useState<ISODate | null>(state.timetableSettings.baseDate);
  const [baseDateError, setBaseDateError] = useState<string | undefined>(undefined);
  const [mode, setMode] = useState<"bulk" | "subject">("bulk");
  const [showOverwriteConfirm, setShowOverwriteConfirm] = useState(false);

  const [cells, setCells] = useState<CellMap>(() => {
    const raw = buildInitialCells(state.timetableMasterSlots);
    const initialBulkClassGroupId = resolveBulkClassGroupId(
      Object.values(raw).map((c) => c.classGroupId),
      state.classGroups,
    );
    // 初期表示は常に一括モードのため、画面上部のクラス選択をマスごとの編集中データにも反映する(T-069b)
    return applyClassGroupIdToAllCells(raw, initialBulkClassGroupId);
  });

  const [bulkClassGroupId, setBulkClassGroupId] = useState<string>(() =>
    resolveBulkClassGroupId(
      state.timetableMasterSlots.map((s) => s.classGroupId),
      state.classGroups,
    ),
  );

  function handleToggleMode(checked: boolean): void {
    const nextMode: "bulk" | "subject" = checked ? "subject" : "bulk";
    if (nextMode === "bulk") {
      const nextBulkClassGroupId = resolveBulkClassGroupId(
        Object.values(cells).map((c) => c.classGroupId),
        state.classGroups,
      );
      setBulkClassGroupId(nextBulkClassGroupId);
      setCells((prev) => applyClassGroupIdToAllCells(prev, nextBulkClassGroupId));
    }
    setMode(nextMode);
  }

  function handleBulkClassGroupChange(classGroupId: string): void {
    setBulkClassGroupId(classGroupId);
    setCells((prev) => applyClassGroupIdToAllCells(prev, classGroupId));
  }

  function updateCellSubject(key: string, subjectId: string): void {
    setCells((prev) => ({ ...prev, [key]: { ...prev[key], subjectId } }));
  }

  function updateCellClassGroup(key: string, classGroupId: string): void {
    setCells((prev) => ({ ...prev, [key]: { ...prev[key], classGroupId } }));
  }

  function commitSave(nextBaseDate: ISODate): void {
    const slots = Object.entries(cells)
      .filter(([, cell]) => cell.subjectId !== "" && cell.classGroupId !== "")
      .map(([key, cell]) => {
        const [day, periodText] = key.split("_");
        return {
          dayOfWeek: day as DayOfWeek,
          period: Number(periodText) as Period,
          subjectId: cell.subjectId,
          classGroupId: cell.classGroupId,
        };
      });

    dispatch(saveTimetableMaster({ slots, baseDate: nextBaseDate }));
    setShowOverwriteConfirm(false);
  }

  function handleSave(): void {
    if (baseDate === null || baseDate === "") {
      setBaseDateError("起算日を入力してください");
      return;
    }
    setBaseDateError(undefined);

    if (mode === "bulk") {
      const hasConflict = state.timetableMasterSlots.some(
        (slot) => slot.classGroupId !== bulkClassGroupId,
      );
      if (hasConflict) {
        setShowOverwriteConfirm(true);
        return;
      }
    }

    commitSave(baseDate);
  }

  const subjectOptions = [
    { label: "未設定", value: "" },
    ...state.subjects.map((subject) => ({ label: subject.name, value: subject.id })),
  ];
  const classGroupOptions = [
    { label: "未設定", value: "" },
    ...state.classGroups.map((classGroup) => ({ label: classGroup.displayName, value: classGroup.id })),
  ];
  const bulkClassGroupName =
    state.classGroups.find((classGroup) => classGroup.id === bulkClassGroupId)?.displayName ?? "";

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
        const key = cellKey(day.value, period);
        const cell = cells[key];
        return (
          <div className={styles.cell}>
            <Select
              aria-label={`${day.label} ${period}時限目 科目`}
              value={cell.subjectId}
              options={subjectOptions}
              onChange={(value) => updateCellSubject(key, value)}
            />
            {mode === "subject" ? (
              <Select
                aria-label={`${day.label} ${period}時限目 クラス`}
                value={cell.classGroupId}
                options={classGroupOptions}
                onChange={(value) => updateCellClassGroup(key, value)}
              />
            ) : null}
          </div>
        );
      },
    })),
  ];

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>時間割マスタ設定</h1>
      <p className={styles.subtitle}>
        標準の週間時間割と起算日を設定します。時間割マスタは教科担任制を考慮してあなた(教員)1人につき1つの共通データで、クラスには紐づきません。マスごとに「科目」と「クラス」の両方を設定します。
      </p>

      <section className={styles.card}>
        <label className={styles.dateField} htmlFor="timetable-master-base-date">
          <span className={styles.label}>起算日</span>
          <DatePicker
            id="timetable-master-base-date"
            value={baseDate}
            error={baseDateError}
            onChange={setBaseDate}
          />
        </label>
        <p className={styles.hint}>この日を含む月曜始まりの週が「第1週」になります。起算日はクラスごとではなく1つだけ設定します。</p>
      </section>

      <section className={styles.card}>
        <div className={styles.modeRow}>
          <Toggle
            checked={mode === "subject"}
            labelOn="教科担任制モード"
            labelOff="一括モード"
            onChange={handleToggleMode}
          />
          <span className={styles.hint}>切り替えても保存済みの内容は失われません(表示・入力方法が変わるだけです)</span>
        </div>
        <p className={styles.hint}>
          {mode === "bulk"
            ? "単一クラスを担任する教員向け。下のクラスを1つ選ぶと、グリッドの全マスに適用されます。マスごとには科目だけを選びます。"
            : "複数クラスを受け持つ教員向け。マスごとに科目とクラスをそれぞれ選べます。"}
        </p>
        {mode === "bulk" ? (
          <label className={styles.dateField} htmlFor="timetable-master-bulk-class">
            <span className={styles.label}>クラス(全マスに適用)</span>
            <Select
              id="timetable-master-bulk-class"
              value={bulkClassGroupId}
              options={state.classGroups.map((classGroup) => ({
                label: classGroup.displayName,
                value: classGroup.id,
              }))}
              onChange={handleBulkClassGroupChange}
            />
          </label>
        ) : null}
      </section>

      <div className={styles.gridWrapper}>
        <Table columns={columns} rows={rows} />
      </div>
      <p className={styles.hint}>未割当のマスは空欄のまま保存できます。タブレット幅ではグリッドを横スクロールできます。</p>

      <div className={styles.saveBar}>
        <span className={styles.saveBarHint}>
          保存すると、この内容と一致する週次時間割の個別変更は自動的に削除されます
        </span>
        <Button variant="primary" onClick={handleSave}>
          保存
        </Button>
      </div>

      <ConfirmDialog
        open={showOverwriteConfirm}
        title="確認"
        message={`保存すると、マスごとに設定されているクラスがすべて「${bulkClassGroupName}」に統一されます。続行しますか`}
        confirmLabel="続行"
        cancelLabel="キャンセル"
        onConfirm={() => {
          if (baseDate !== null && baseDate !== "") {
            commitSave(baseDate);
          }
        }}
        onCancel={() => setShowOverwriteConfirm(false)}
      />
    </div>
  );
}
