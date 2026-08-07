import { useState } from "react";
import type { FormEvent } from "react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { EmptyState } from "../../components/EmptyState";
import { ErrorMessage } from "../../components/ErrorMessage";
import { Input } from "../../components/Input";
import { Table } from "../../components/Table";
import { Toggle } from "../../components/Toggle";
import { createClassGroup, deleteClassGroup } from "../../state/actions";
import { useAppState } from "../../state/AppStateContext";
import styles from "./ClassManagementPage.module.css";

interface PendingDelete {
  id: string;
  displayName: string;
}

// F1(作成)。クラスの切り替え自体はヘッダーのクラス切替(features/layout/Header.tsx)から行う
export function ClassManagementPage() {
  const { state, dispatch } = useAppState();
  const [gradeText, setGradeText] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isSpecialNeeds, setIsSpecialNeeds] = useState(false);
  const [gradeError, setGradeError] = useState<string | undefined>(undefined);
  const [displayNameError, setDisplayNameError] = useState<string | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [blockedDeleteMessage, setBlockedDeleteMessage] = useState<string | null>(null);

  function handleToggleSpecialNeeds(checked: boolean): void {
    setIsSpecialNeeds(checked);
    if (checked) {
      setGradeText("");
      setGradeError(undefined);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const trimmedName = displayName.trim();
    let hasError = false;

    if (!isSpecialNeeds && gradeText.trim() === "") {
      setGradeError("学年を入力してください");
      hasError = true;
    } else {
      setGradeError(undefined);
    }

    if (trimmedName === "") {
      setDisplayNameError("クラス表示名を入力してください");
      hasError = true;
    } else {
      setDisplayNameError(undefined);
    }

    if (hasError) {
      return;
    }

    dispatch(
      createClassGroup({
        grade: isSpecialNeeds ? "特支" : Number(gradeText),
        displayName: trimmedName,
      }),
    );

    setGradeText("");
    setDisplayName("");
    setIsSpecialNeeds(false);
  }

  function handleDeleteRequest(classGroupId: string): void {
    const target = state.classGroups.find((g) => g.id === classGroupId);
    if (!target) {
      return;
    }

    const hasStudents = state.students.some((s) => s.classGroupId === classGroupId);
    if (hasStudents) {
      setPendingDelete(null);
      setBlockedDeleteMessage(
        `「${target.displayName}」には生徒が登録されているため削除できません。先に生徒名簿から生徒を削除してください。`,
      );
      return;
    }

    setBlockedDeleteMessage(null);
    setPendingDelete({ id: target.id, displayName: target.displayName });
  }

  function handleConfirmDelete(): void {
    if (!pendingDelete) {
      return;
    }
    dispatch(deleteClassGroup({ classGroupId: pendingDelete.id }));
    setPendingDelete(null);
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>クラス管理</h1>
      <p className={styles.subtitle}>
        新しいクラスを作成します。クラスの切り替えはヘッダーのクラス切替から行います。
      </p>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>クラスを作成</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.fields}>
            <div className={styles.gradeField}>
              <label className={styles.label} htmlFor="class-grade">
                学年
              </label>
              <Input
                id="class-grade"
                type="number"
                value={gradeText}
                placeholder="例: 3"
                disabled={isSpecialNeeds}
                error={gradeError}
                onChange={setGradeText}
              />
            </div>
            <div className={styles.nameField}>
              <label className={styles.label} htmlFor="class-name">
                クラス表示名
              </label>
              <Input
                id="class-name"
                type="text"
                value={displayName}
                placeholder="例: 3年2組、ひまわり組"
                error={displayNameError}
                onChange={setDisplayName}
              />
            </div>
          </div>

          <div className={styles.toggleRow}>
            <Toggle
              checked={isSpecialNeeds}
              labelOn="特支"
              labelOff="通常学年"
              onChange={handleToggleSpecialNeeds}
            />
            <p className={styles.toggleHint}>
              特別支援学級等、学年をまたぐクラス。ONにすると学年の代わりに「特支」として登録します(例:
              ひまわり組)
            </p>
          </div>

          <div className={styles.submitRow}>
            <Button variant="primary" type="submit">
              作成
            </Button>
          </div>
        </form>
      </section>

      <section>
        <h2 className={styles.sectionTitle}>登録済みクラス</h2>
        {blockedDeleteMessage ? <ErrorMessage message={blockedDeleteMessage} /> : null}
        {state.classGroups.length === 0 ? (
          <EmptyState
            title="まだクラスがありません"
            description="上のフォームから最初のクラスを作成してください"
          />
        ) : (
          <Table
            columns={[
              { key: "displayName", label: "表示名" },
              {
                key: "grade",
                label: "学年",
                render: (row) =>
                  row.grade === "特支" ? (
                    <Badge variant="neutral" label="特支" />
                  ) : (
                    String(row.grade)
                  ),
              },
              { key: "classNumber", label: "組番号" },
              {
                key: "actions",
                label: "操作",
                render: (_row, context) => (
                  <Button
                    variant="secondary"
                    size="sm"
                    iconOnly
                    aria-label="クラスを削除"
                    onClick={() => context.onRowAction?.("delete")}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                      focusable="false"
                      className={styles.deleteIcon}
                    >
                      <path d="M6 2a1 1 0 0 0-1 1v.5H2.75a.75.75 0 0 0 0 1.5h.34l.6 8.4A1.75 1.75 0 0 0 5.44 15h5.12a1.75 1.75 0 0 0 1.75-1.6l.6-8.4h.34a.75.75 0 0 0 0-1.5H11V3a1 1 0 0 0-1-1H6Zm4 1.5V3H6v.5h4ZM4.6 5l.58 8.29a.25.25 0 0 0 .25.21h5.12a.25.25 0 0 0 .25-.21L11.4 5H4.6Z" />
                    </svg>
                  </Button>
                ),
              },
            ]}
            rows={state.classGroups.map((group): Record<string, unknown> => ({ ...group }))}
            onRowAction={(rowId, action) => {
              if (action === "delete") {
                handleDeleteRequest(rowId);
              }
            }}
          />
        )}
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        message={pendingDelete ? `「${pendingDelete.displayName}」を削除しますか?` : ""}
        confirmLabel="削除"
        danger
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
