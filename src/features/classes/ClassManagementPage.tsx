import { useState } from "react";
import type { FormEvent } from "react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Input } from "../../components/Input";
import { Table } from "../../components/Table";
import { Toggle } from "../../components/Toggle";
import { createClassGroup } from "../../state/actions";
import { useAppState } from "../../state/AppStateContext";
import styles from "./ClassManagementPage.module.css";

// F1(作成)。クラスの切り替え自体はヘッダーのクラス切替(features/layout/Header.tsx)から行う
export function ClassManagementPage() {
  const { state, dispatch } = useAppState();
  const [gradeText, setGradeText] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isSpecialNeeds, setIsSpecialNeeds] = useState(false);
  const [gradeError, setGradeError] = useState<string | undefined>(undefined);
  const [displayNameError, setDisplayNameError] = useState<string | undefined>(undefined);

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

          <Button variant="primary" type="submit">
            作成
          </Button>
        </form>
      </section>

      <section>
        <h2 className={styles.sectionTitle}>登録済みクラス</h2>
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
            ]}
            rows={state.classGroups.map((group): Record<string, unknown> => ({ ...group }))}
          />
        )}
      </section>
    </div>
  );
}
