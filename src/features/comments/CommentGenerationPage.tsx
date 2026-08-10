import { useEffect, useRef, useState } from "react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import { Textarea } from "../../components/Textarea";
import { saveManualComment } from "../../state/actions";
import { useAppState } from "../../state/AppStateContext";
import type { CommentSource } from "../../types/entities";
import styles from "./CommentGenerationPage.module.css";

const SOURCE_LABELS: Record<CommentSource, string> = {
  "ai-direct": "直接生成",
  "ai-pasted": "コピペ運用",
  manual: "手動作成",
};

const SAVED_INDICATOR_MS = 2500;

function parseTargetLength(raw: string): number | null {
  if (raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isNaN(value) ? null : value;
}

export interface CommentGenerationPageProps {
  selectedClassGroupId: string | null;
  onSelectClassGroup: (classGroupId: string) => void;
  onNavigateToStudentRoster: (classGroupId: string) => void;
}

// F9(所感生成・編集画面、MVPでは手動作成のみ)。F7(直接生成)・F8(プロンプトコピー運用)はPart 2で追加する
export function CommentGenerationPage({
  selectedClassGroupId,
  onSelectClassGroup,
  onNavigateToStudentRoster,
}: CommentGenerationPageProps) {
  const { state, dispatch } = useAppState();

  // 目安の文字数は生徒全員で共通のため、生徒ごとではなくクラス選択の隣で一括管理する
  const [targetLengthInput, setTargetLengthInput] = useState("");
  const [expandedStudentIds, setExpandedStudentIds] = useState<Set<string>>(new Set());
  const [draftByStudentId, setDraftByStudentId] = useState<Record<string, string>>({});
  const [justSavedStudentIds, setJustSavedStudentIds] = useState<Set<string>>(new Set());
  const savedTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    setExpandedStudentIds(new Set());
    setDraftByStudentId({});
    setJustSavedStudentIds(new Set());
  }, [selectedClassGroupId]);

  useEffect(() => {
    const timers = savedTimersRef.current;
    return () => {
      for (const timerId of Object.values(timers)) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  if (state.classGroups.length === 0) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>所感生成・編集</h1>
        <EmptyState
          title="クラスがまだありません"
          description="先にクラス管理画面でクラスを作成してください"
        />
      </div>
    );
  }

  const selectedClassGroup = state.classGroups.find((c) => c.id === selectedClassGroupId) ?? null;
  const classStudents = state.students.filter((s) => s.classGroupId === selectedClassGroupId);
  const targetLength = parseTargetLength(targetLengthInput);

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
      if (prev[studentId] !== undefined) {
        return prev;
      }
      const existingComment = state.comments.find((c) => c.studentId === studentId);
      return { ...prev, [studentId]: existingComment?.text ?? "" };
    });
  }

  function handleSave(studentId: string): void {
    const text = draftByStudentId[studentId];
    if (text === undefined) return;
    dispatch(saveManualComment({ studentId, text, targetLength }));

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

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>所感生成・編集</h1>
      <p className={styles.subtitle}>
        生徒名をタップすると所感の編集エリアが開きます。直接入力して保存すると「手動作成」として記録されます。
      </p>

      <div className={styles.selectGroup}>
        <label className={styles.selectField}>
          <span className={styles.label}>クラス</span>
          <Select
            value={selectedClassGroupId ?? ""}
            options={state.classGroups.map((c) => ({ label: c.displayName, value: c.id }))}
            onChange={onSelectClassGroup}
          />
        </label>
        <label className={styles.targetLengthField}>
          <span className={styles.label}>目安の文字数</span>
          <Input
            type="number"
            value={targetLengthInput}
            placeholder="例: 150"
            onChange={setTargetLengthInput}
          />
        </label>
      </div>
      <p className={styles.syncHint}>
        クラス選択はヘッダーのクラス切替と連動します。目安の文字数はこのクラスの生徒全員に共通で適用されます。
      </p>

      {classStudents.length === 0 ? (
        <EmptyState
          title={`「${selectedClassGroup?.displayName ?? ""}」に生徒が登録されていません`}
          description="生徒名簿画面から生徒を一括登録してください"
          action={{
            label: "生徒名簿画面へ",
            onClick: () => selectedClassGroupId && onNavigateToStudentRoster(selectedClassGroupId),
          }}
        />
      ) : (
        <ul className={styles.studentList}>
          {classStudents.map((student) => {
            const isExpanded = expandedStudentIds.has(student.id);
            const existingComment = state.comments.find((c) => c.studentId === student.id) ?? null;
            const draft = draftByStudentId[student.id];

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
                    {existingComment ? (
                      <>
                        <Badge variant="neutral" label="作成済み" />
                        <span className={styles.charCountHint}>
                          {existingComment.text.length}
                          {targetLength != null ? `/${targetLength}` : ""}
                          文字
                        </span>
                      </>
                    ) : null}
                  </span>
                </button>

                {isExpanded && draft !== undefined ? (
                  <div className={styles.rowBody}>
                    <div className={styles.editorHeader}>
                      <span className={styles.editorTitle}>所感の編集</span>
                      {existingComment ? (
                        <Badge
                          variant="neutral"
                          label={`作成方法: ${SOURCE_LABELS[existingComment.source]}`}
                        />
                      ) : null}
                    </div>
                    <Textarea
                      value={draft}
                      rows={8}
                      placeholder="ここに直接入力して手動作成することもできます"
                      onChange={(text) =>
                        setDraftByStudentId((prev) => ({ ...prev, [student.id]: text }))
                      }
                    />
                    <p className={styles.charCount}>
                      {draft.length}文字{targetLength != null ? `(目安${targetLength}文字)` : ""}
                    </p>
                    <div className={styles.rowActions}>
                      <Button variant="primary" onClick={() => handleSave(student.id)}>
                        保存
                      </Button>
                      {justSavedStudentIds.has(student.id) ? (
                        <span className={styles.savedIndicator}>所感を保存しました</span>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
