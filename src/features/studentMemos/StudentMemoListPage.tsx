import { useState } from "react";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Select } from "../../components/Select";
import { Table } from "../../components/Table";
import { Tabs } from "../../components/Tabs";
import { Textarea } from "../../components/Textarea";
import { Toggle } from "../../components/Toggle";
import { deleteMemo, saveMemo, updateMemoShareStatus } from "../../state/actions";
import { useAppState } from "../../state/AppStateContext";
import { selectStudentMemosByDate, selectStudentMemosBySubject } from "../../state/selectors";
import type { Memo } from "../../types/entities";
import styles from "./StudentMemoListPage.module.css";

type Order = "date" | "subject";

interface MemoGroup {
  label: string | null;
  memos: Memo[];
}

export interface StudentMemoListPageProps {
  selectedClassGroupId: string | null;
  onSelectClassGroup: (classGroupId: string) => void;
  // 生徒名簿画面・授業記録画面からの遷移(design.md 3.1節)で渡された場合、
  // そのクラス・生徒を初期選択する。渡されなければクラスの先頭の生徒がデフォルト
  initialParams?: { classGroupId: string; studentId: string };
  // 直前の画面が無い(起動直後で遷移元が無い)場合はundefined。「戻る」操作自体を表示しない
  onNavigateBack?: () => void;
  onNavigateToStudentRoster: (classGroupId: string) => void;
}

// F6(生徒別メモ一覧画面)
export function StudentMemoListPage({
  selectedClassGroupId,
  onSelectClassGroup,
  initialParams,
  onNavigateBack,
  onNavigateToStudentRoster,
}: StudentMemoListPageProps) {
  const { state, dispatch } = useAppState();

  const [selectedStudentIdRaw, setSelectedStudentIdRaw] = useState<string | null>(
    () => initialParams?.studentId ?? null,
  );
  const [order, setOrder] = useState<Order>("date");
  const [editingMemoId, setEditingMemoId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [toggledMemoIds, setToggledMemoIds] = useState<Set<string>>(new Set());

  if (state.classGroups.length === 0) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>生徒別メモ一覧</h1>
        <EmptyState
          title="クラスがまだありません"
          description="先にクラス管理画面でクラスを作成してください"
        />
      </div>
    );
  }

  const selectedClassGroup = state.classGroups.find((c) => c.id === selectedClassGroupId) ?? null;
  const classStudents = state.students.filter((s) => s.classGroupId === selectedClassGroupId);
  const selectedStudentId =
    selectedStudentIdRaw && classStudents.some((s) => s.id === selectedStudentIdRaw)
      ? selectedStudentIdRaw
      : (classStudents[0]?.id ?? null);
  const selectedStudent = classStudents.find((s) => s.id === selectedStudentId) ?? null;

  const groups: MemoGroup[] =
    !selectedStudentId
      ? []
      : order === "date"
        ? [{ label: null, memos: selectStudentMemosByDate(state, selectedStudentId) }]
        : selectStudentMemosBySubject(state, selectedStudentId).map((g) => ({
            label: state.subjects.find((s) => s.id === g.subjectId)?.name ?? "(科目不明)",
            memos: g.memos,
          }));
  const totalMemoCount = groups.reduce((sum, g) => sum + g.memos.length, 0);

  function startEdit(memo: Memo): void {
    setEditingMemoId(memo.id);
    setEditingText(memo.text);
  }

  function cancelEdit(): void {
    setEditingMemoId(null);
  }

  function saveEdit(memo: Memo): void {
    dispatch(
      saveMemo({
        studentId: memo.studentId,
        subjectId: memo.subjectId,
        date: memo.date,
        period: memo.period,
        text: editingText,
        shareStatus: memo.shareStatus,
      }),
    );
    setEditingMemoId(null);
  }

  function handleToggleShare(memo: Memo): void {
    dispatch(
      updateMemoShareStatus({
        memoId: memo.id,
        shareStatus: memo.shareStatus === "shared" ? "private" : "shared",
      }),
    );
    setToggledMemoIds((prev) => new Set(prev).add(memo.id));
  }

  function handleDelete(memo: Memo): void {
    dispatch(deleteMemo({ memoId: memo.id }));
  }

  function renderShareToggle(memo: Memo) {
    const isShared = memo.shareStatus === "shared";
    return (
      <div>
        <Toggle
          checked={isShared}
          labelOn="共有する"
          labelOff="共有しない"
          onChange={() => handleToggleShare(memo)}
        />
        {toggledMemoIds.has(memo.id) ? (
          <p className={styles.shareWarning}>過去にAIへ送信済みの内容そのものは取り消せません</p>
        ) : null}
      </div>
    );
  }

  function renderTextCell(memo: Memo) {
    if (editingMemoId === memo.id) {
      return <Textarea value={editingText} rows={3} onChange={setEditingText} />;
    }
    return <p className={styles.memoText}>{memo.text}</p>;
  }

  function renderActions(memo: Memo) {
    if (editingMemoId === memo.id) {
      return (
        <div className={styles.actionButtons}>
          <Button variant="primary" size="sm" onClick={() => saveEdit(memo)}>
            保存
          </Button>
          <Button variant="secondary" size="sm" onClick={cancelEdit}>
            キャンセル
          </Button>
        </div>
      );
    }
    return (
      <div className={styles.actionButtons}>
        <Button variant="text" size="sm" onClick={() => startEdit(memo)}>
          編集
        </Button>
        <Button variant="text" size="sm" onClick={() => handleDelete(memo)}>
          削除
        </Button>
      </div>
    );
  }

  function renderGroup(group: MemoGroup) {
    const showSubjectColumn = group.label === null;
    const rows = group.memos.map((m) => ({ id: m.id }));
    const findMemo = (id: string): Memo => group.memos.find((m) => m.id === id)!;

    const columns = [
      {
        key: "date",
        label: "日付・時限",
        render: (row: Record<string, unknown>) => {
          const memo = findMemo(String(row.id));
          return (
            <span>
              {memo.date}
              <br />
              <span className={styles.periodText}>{memo.period}時限目</span>
            </span>
          );
        },
      },
      ...(showSubjectColumn
        ? [
            {
              key: "subjectName",
              label: "科目",
              render: (row: Record<string, unknown>) => {
                const memo = findMemo(String(row.id));
                return state.subjects.find((s) => s.id === memo.subjectId)?.name ?? "";
              },
            },
          ]
        : []),
      {
        key: "shareStatus",
        label: "共有区分",
        render: (row: Record<string, unknown>) => renderShareToggle(findMemo(String(row.id))),
      },
      {
        key: "text",
        label: "本文",
        render: (row: Record<string, unknown>) => renderTextCell(findMemo(String(row.id))),
      },
      {
        key: "actions",
        label: "操作",
        render: (row: Record<string, unknown>) => renderActions(findMemo(String(row.id))),
      },
    ];

    return (
      <div key={group.label ?? "__date_order__"} className={styles.group}>
        {group.label ? <h2 className={styles.groupHeading}>{group.label}</h2> : null}
        <div className={styles.desktopTable}>
          <Table columns={columns} rows={rows} />
        </div>
        <div className={styles.tabletCards}>
          {group.memos.map((memo) => (
            <div key={memo.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <span className={styles.cardDate}>
                  {memo.date}({memo.period}時限目)
                  {showSubjectColumn ? (
                    <span className={styles.cardSubject}>
                      {" "}
                      {state.subjects.find((s) => s.id === memo.subjectId)?.name ?? ""}
                    </span>
                  ) : null}
                </span>
                {renderActions(memo)}
              </div>
              <div className={styles.cardShare}>{renderShareToggle(memo)}</div>
              {renderTextCell(memo)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {onNavigateBack ? (
        <div className={styles.backButtonRow}>
          <Button variant="text" size="sm" onClick={onNavigateBack}>
            ← 戻る
          </Button>
        </div>
      ) : null}
      <h1 className={styles.title}>生徒別メモ一覧</h1>
      <p className={styles.subtitle}>
        クラス・生徒を選んで、これまでのメモを振り返ります。所感を作成する前の確認に使います。生徒名簿画面・授業記録画面の各生徒からも、直接この画面へ移動できます。
      </p>

      <div className={styles.controlsBar}>
        <div className={styles.selectGroup}>
          <label className={styles.selectField}>
            <span className={styles.label}>クラス</span>
            <Select
              value={selectedClassGroupId ?? ""}
              options={state.classGroups.map((c) => ({ label: c.displayName, value: c.id }))}
              onChange={onSelectClassGroup}
            />
          </label>
          <label className={styles.selectField}>
            <span className={styles.label}>生徒</span>
            <Select
              value={selectedStudentId ?? ""}
              options={classStudents.map((s) => ({ label: s.name, value: s.id }))}
              disabled={classStudents.length === 0}
              onChange={setSelectedStudentIdRaw}
            />
          </label>
        </div>
        {classStudents.length > 0 ? (
          <Tabs
            items={[
              { label: "日付順", value: "date" },
              { label: "教科別", value: "subject" },
            ]}
            value={order}
            onChange={(value) => setOrder(value as Order)}
            aria-label="表示順"
          />
        ) : null}
      </div>
      <p className={styles.syncHint}>クラス選択はヘッダーのクラス切替と連動します。</p>

      {classStudents.length === 0 ? (
        <EmptyState
          title={`「${selectedClassGroup?.displayName ?? ""}」に生徒が登録されていません`}
          description="生徒名簿画面から生徒を一括登録してください"
          action={{
            label: "生徒名簿画面へ",
            onClick: () => selectedClassGroupId && onNavigateToStudentRoster(selectedClassGroupId),
          }}
        />
      ) : totalMemoCount === 0 ? (
        <EmptyState
          title="まだメモがありません"
          description={`授業記録画面から${selectedStudent?.name ?? ""}さんのメモを記録してください`}
        />
      ) : (
        groups.map((group) => renderGroup(group))
      )}
    </div>
  );
}
