import { useEffect, useState } from "react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { EmptyState } from "../../components/EmptyState";
import { ErrorMessage } from "../../components/ErrorMessage";
import { FileInput } from "../../components/FileInput";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import { Table } from "../../components/Table";
import { Tabs } from "../../components/Tabs";
import { Textarea } from "../../components/Textarea";
import { describeStudentImportError, parseStudentImport } from "../../domain/csvImport";
import type { StudentImportError } from "../../domain/csvImport";
import { buildPseudonymCode } from "../../domain/pseudonym";
import { deleteStudent, importStudents, updateStudent } from "../../state/actions";
import { useAppState } from "../../state/AppStateContext";
import styles from "./StudentRosterPage.module.css";

export interface StudentRosterPageProps {
  selectedClassGroupId: string | null;
  onSelectClassGroup: (classGroupId: string) => void;
  onNavigateToStudentMemoList: (classGroupId: string, studentId: string) => void;
}

type ImportTab = "csv" | "paste";

interface ImportOutcome {
  addedCount: number;
  errors: StudentImportError[];
}

interface PendingDeleteStudent {
  id: string;
  name: string;
}

// F2。クラスの切り替え自体はヘッダーのクラス切替(features/layout/Header.tsx)とこの画面上部のSelectで双方向に同期する
export function StudentRosterPage({
  selectedClassGroupId,
  onSelectClassGroup,
  onNavigateToStudentMemoList,
}: StudentRosterPageProps) {
  const { state, dispatch } = useAppState();

  const [importTab, setImportTab] = useState<ImportTab>("csv");
  const [csvText, setCsvText] = useState("");
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [importOutcome, setImportOutcome] = useState<ImportOutcome | null>(null);

  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [editAttendanceNumber, setEditAttendanceNumber] = useState("");
  const [editName, setEditName] = useState("");
  const [editAttendanceNumberError, setEditAttendanceNumberError] = useState<string | undefined>(
    undefined,
  );
  const [editNameError, setEditNameError] = useState<string | undefined>(undefined);

  const [pendingDelete, setPendingDelete] = useState<PendingDeleteStudent | null>(null);

  // 未指定時はresolveSelectedClassGroupIdと同じ考え方でstate.classGroups[0]にフォールバックする
  const selectedClassGroup =
    state.classGroups.find((g) => g.id === selectedClassGroupId) ?? state.classGroups[0] ?? null;

  // ヘッダー側のクラス切替で選択中クラスが変わった場合もインポート結果・編集中行・削除確認をリセットする
  // (このページ内のSelectだけでなく、双方向同期しているヘッダーのSelectからの変更もここで一括して拾う)
  useEffect(() => {
    setImportOutcome(null);
    setEditingStudentId(null);
    setPendingDelete(null);
  }, [selectedClassGroup?.id]);

  if (!selectedClassGroup) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>生徒名簿</h1>
        <p className={styles.subtitle}>クラスを選び、生徒を一括登録します。</p>
        <EmptyState
          title="クラスがまだありません"
          description="先にクラス管理画面でクラスを作成してください"
        />
      </div>
    );
  }

  const classStudents = state.students.filter((s) => s.classGroupId === selectedClassGroup.id);

  async function handleCsvFileSelect(file: File): Promise<void> {
    const text = await file.text();
    setCsvFileName(file.name);
    setCsvText(text);
  }

  function handleRunImport(): void {
    const raw = importTab === "csv" ? csvText : pasteText;
    const result = parseStudentImport(raw, classStudents);
    if (result.validRows.length > 0) {
      dispatch(importStudents({ classGroupId: selectedClassGroup.id, rows: result.validRows }));
    }
    setImportOutcome({ addedCount: result.validRows.length, errors: result.errors });
  }

  function startEdit(studentId: string): void {
    const student = classStudents.find((s) => s.id === studentId);
    if (!student) {
      return;
    }
    setEditingStudentId(student.id);
    setEditAttendanceNumber(String(student.attendanceNumber));
    setEditName(student.name);
    setEditAttendanceNumberError(undefined);
    setEditNameError(undefined);
  }

  function cancelEdit(): void {
    setEditingStudentId(null);
    setEditAttendanceNumberError(undefined);
    setEditNameError(undefined);
  }

  function saveEdit(): void {
    let hasError = false;
    const attendanceNumber = Number(editAttendanceNumber);

    if (editAttendanceNumber.trim() === "" || !Number.isInteger(attendanceNumber)) {
      setEditAttendanceNumberError("出席番号を入力してください");
      hasError = true;
    } else {
      setEditAttendanceNumberError(undefined);
    }

    const trimmedName = editName.trim();
    if (trimmedName === "") {
      setEditNameError("氏名を入力してください");
      hasError = true;
    } else {
      setEditNameError(undefined);
    }

    if (hasError || !editingStudentId) {
      return;
    }

    const isDuplicate = classStudents.some(
      (s) => s.id !== editingStudentId && s.attendanceNumber === attendanceNumber,
    );
    if (isDuplicate) {
      setEditAttendanceNumberError("この出席番号は既に使われています");
      return;
    }

    dispatch(updateStudent({ studentId: editingStudentId, name: trimmedName, attendanceNumber }));
    setEditingStudentId(null);
  }

  function handleDeleteRequest(studentId: string): void {
    const target = classStudents.find((s) => s.id === studentId);
    if (!target) {
      return;
    }
    setPendingDelete({ id: target.id, name: target.name });
  }

  function handleConfirmDelete(): void {
    if (!pendingDelete) {
      return;
    }
    dispatch(deleteStudent({ studentId: pendingDelete.id }));
    setPendingDelete(null);
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>生徒名簿</h1>
      <p className={styles.subtitle}>
        クラスを選び、生徒を一括登録します。氏名・仮名コードもここで確認できます。
      </p>

      <div className={styles.classSelectRow}>
        <label className={styles.label} htmlFor="roster-class-select">
          クラス
        </label>
        <Select
          id="roster-class-select"
          value={selectedClassGroup.id}
          onChange={onSelectClassGroup}
          options={state.classGroups.map((g) => ({ label: g.displayName, value: g.id }))}
        />
      </div>
      <p className={styles.classSelectHint}>
        ここで選んだクラスは、ヘッダーのクラス切替とも連動します。以降のインポート・一覧はこのクラス向けです。
      </p>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>生徒名簿をインポート</h2>
        <Tabs
          items={[
            { label: "CSVアップロード", value: "csv" },
            { label: "貼り付け", value: "paste" },
          ]}
          value={importTab}
          onChange={(value) => setImportTab(value as ImportTab)}
        />
        <p className={styles.formatHint}>
          1行につき「出席番号,氏名」の形式で入力してください(ヘッダー行は不要です)。
        </p>

        <div className={styles.importPanel}>
          {importTab === "csv" ? (
            <>
              <FileInput accept=".csv" onSelect={handleCsvFileSelect} />
              {csvFileName ? <p className={styles.fileName}>選択中: {csvFileName}</p> : null}
            </>
          ) : (
            <Textarea
              value={pasteText}
              onChange={setPasteText}
              rows={6}
              placeholder={"6,山本大輔\n7,渡辺さくら"}
            />
          )}
        </div>

        <div className={styles.submitRow}>
          <Button variant="primary" onClick={handleRunImport}>
            インポートを実行
          </Button>
        </div>

        {importOutcome ? (
          <div className={styles.importResult}>
            <p className={styles.importSuccess}>
              <svg className={styles.successIcon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-6.5 6.5a.75.75 0 0 1-1.06 0l-3-3a.75.75 0 1 1 1.06-1.06l2.47 2.47 5.97-5.97a.75.75 0 0 1 1.06 0Z" />
              </svg>
              {importOutcome.addedCount}件を「{selectedClassGroup.displayName}」に登録しました
            </p>
            {importOutcome.errors.length > 0 ? (
              <div className={styles.importErrors}>
                <p className={styles.importErrorsHeading}>
                  {importOutcome.errors.length}件のエラー行がありました
                </p>
                <ul className={styles.importErrorList}>
                  {importOutcome.errors.map((error) => (
                    <li key={`${error.rowNumber}-${error.raw}`} className={styles.importErrorItem}>
                      <ErrorMessage
                        message={`${error.rowNumber}行目「${error.raw || "(空行)"}」: ${describeStudentImportError(error.reason)}`}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <section>
        <h2 className={styles.sectionTitle}>生徒一覧</h2>
        {classStudents.length === 0 ? (
          <EmptyState
            title="生徒名簿をインポートしてください"
            description="上の欄からCSVまたは貼り付けで一括登録できます"
          />
        ) : (
          <Table
            columns={[
              {
                key: "attendanceNumber",
                label: "出席番号",
                render: (row) => {
                  const studentId = String(row.id);
                  if (studentId !== editingStudentId) {
                    return String(row.attendanceNumber);
                  }
                  return (
                    <div className={styles.editCell}>
                      <Input
                        type="number"
                        value={editAttendanceNumber}
                        error={editAttendanceNumberError}
                        onChange={setEditAttendanceNumber}
                      />
                    </div>
                  );
                },
              },
              {
                key: "name",
                label: "氏名",
                render: (row) => {
                  const studentId = String(row.id);
                  if (studentId !== editingStudentId) {
                    return String(row.name);
                  }
                  return (
                    <div className={styles.editCell}>
                      <Input type="text" value={editName} error={editNameError} onChange={setEditName} />
                    </div>
                  );
                },
              },
              {
                key: "pseudonymCode",
                label: "仮名コード",
                render: (row) => (
                  <Badge
                    variant="neutral"
                    label={buildPseudonymCode(
                      selectedClassGroup.grade,
                      selectedClassGroup.classNumber,
                      Number(row.attendanceNumber),
                    )}
                  />
                ),
              },
              {
                key: "actions",
                label: "操作",
                render: (row, context) => {
                  const studentId = String(row.id);
                  const studentName = String(row.name);

                  if (studentId === editingStudentId) {
                    return (
                      <div className={styles.actionButtons}>
                        <Button variant="primary" size="sm" onClick={saveEdit}>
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
                      <Button
                        variant="text"
                        size="sm"
                        iconOnly
                        aria-label={`${studentName}さんのメモ一覧を見る`}
                        onClick={() => onNavigateToStudentMemoList(selectedClassGroup.id, studentId)}
                      >
                        <svg
                          className={styles.actionIcon}
                          viewBox="0 0 16 16"
                          aria-hidden="true"
                          focusable="false"
                        >
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M4 2.5A1.5 1.5 0 0 1 5.5 1h4.379a1.5 1.5 0 0 1 1.06.44l1.622 1.621a1.5 1.5 0 0 1 .439 1.06V13.5A1.5 1.5 0 0 1 11.5 15h-6A1.5 1.5 0 0 1 4 13.5v-11ZM6 6.75a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 0 1.5h-2.5a.75.75 0 0 1-.75-.75Zm.75 2.25a.75.75 0 0 0 0 1.5h2.5a.75.75 0 0 0 0-1.5h-2.5Z"
                          />
                        </svg>
                      </Button>
                      <Button
                        variant="text"
                        size="sm"
                        iconOnly
                        aria-label="編集"
                        onClick={() => startEdit(studentId)}
                      >
                        <svg
                          className={styles.actionIcon}
                          viewBox="0 0 16 16"
                          aria-hidden="true"
                          focusable="false"
                        >
                          <path d="M11.5 2.5a1.5 1.5 0 0 1 2.12 2.12l-7.5 7.5-2.83.71.71-2.83 7.5-7.5Z" />
                        </svg>
                      </Button>
                      <Button
                        variant="text"
                        size="sm"
                        iconOnly
                        aria-label="削除"
                        onClick={() => context.onRowAction?.("delete")}
                      >
                        <svg
                          className={styles.actionIcon}
                          viewBox="0 0 16 16"
                          aria-hidden="true"
                          focusable="false"
                        >
                          <path d="M6 2a1 1 0 0 0-1 1v.5H2.75a.75.75 0 0 0 0 1.5h.34l.6 8.4A1.75 1.75 0 0 0 5.44 15h5.12a1.75 1.75 0 0 0 1.75-1.6l.6-8.4h.34a.75.75 0 0 0 0-1.5H11V3a1 1 0 0 0-1-1H6Zm4 1.5V3H6v.5h4ZM4.6 5l.58 8.29a.25.25 0 0 0 .25.21h5.12a.25.25 0 0 0 .25-.21L11.4 5H4.6Z" />
                        </svg>
                      </Button>
                    </div>
                  );
                },
              },
            ]}
            rows={classStudents.map((s): Record<string, unknown> => ({ ...s }))}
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
        title="生徒を削除しますか?"
        message={
          pendingDelete
            ? `${pendingDelete.name}さんを削除します。この生徒の過去メモは参照できなくなります。削除しますか?`
            : ""
        }
        confirmLabel="削除する"
        danger
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
