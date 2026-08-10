import { format } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { Banner } from "../../components/Banner";
import { Button } from "../../components/Button";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { ErrorMessage } from "../../components/ErrorMessage";
import { FileInput } from "../../components/FileInput";
import { buildExportedData, validateImportFile, validateImportedData } from "../../domain/validators";
import { importReplace, recordExport } from "../../state/actions";
import { useAppState } from "../../state/AppStateContext";
import type { AppState, ExportedData } from "../../types/appState";
import styles from "./SettingsPage.module.css";

const EXPORT_DONE_INDICATOR_MS = 2500;

function downloadExportedData(data: ExportedData): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const dateStr = format(new Date(), "yyyy-MM-dd");
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `kyoshitsu-note-export-${dateStr}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

// 設定画面。AIプロバイダ設定(F7・F8の前提設定)はPart 2で後回しにしているため未実装で、
// 現時点ではエクスポート/インポートセクション(F10)のみを表示する(screens.md「設定画面」参照)
export function SettingsPage() {
  const { state, dispatch } = useAppState();

  const [justExported, setJustExported] = useState(false);
  const exportTimerRef = useRef<number | null>(null);

  const [importFileError, setImportFileError] = useState<string | null>(null);
  const [pendingImportData, setPendingImportData] = useState<ExportedData | null>(null);
  const [importResult, setImportResult] = useState<{ ok: true } | { ok: false; message: string } | null>(
    null,
  );
  // インポート実行直前のclassGroups参照を保持し、成否判定に使う(handleConfirmImport参照)
  const importAttemptRef = useRef<{ beforeClassGroups: AppState["classGroups"] } | null>(null);

  useEffect(() => {
    const attempt = importAttemptRef.current;
    if (!attempt) return;
    importAttemptRef.current = null;
    // reducerはIMPORT_REPLACE失敗時、内容はstateと同一だが新しい参照の状態を返す(reducer.ts参照)。
    // 成功時はインポートしたファイルの内容から新規に構築したclassGroups配列(常に新しい参照)に
    // 置き換わるが、失敗時はstateを浅くコピーするだけなのでclassGroups配列の参照自体は変化しない。
    // そのためこの参照比較は、インポート内容が現在のデータと完全に同一だった場合(例: 直前に
    // エクスポートしたファイルをそのまま再インポートする等)でも正しく成功と判定できる
    if (state.classGroups === attempt.beforeClassGroups) {
      setImportResult({
        ok: false,
        message:
          "保存容量の上限に達したため、インポートを中断しました(変更前の状態を保持しています)。エクスポートで既存データを整理してから、再度お試しください。",
      });
    } else {
      setImportResult({ ok: true });
    }
  }, [state]);

  useEffect(() => {
    return () => {
      if (exportTimerRef.current) {
        window.clearTimeout(exportTimerRef.current);
      }
    };
  }, []);

  function handleExport(): void {
    downloadExportedData(buildExportedData(state));
    dispatch(recordExport({ exportedAt: new Date().toISOString() }));

    setJustExported(true);
    if (exportTimerRef.current) {
      window.clearTimeout(exportTimerRef.current);
    }
    exportTimerRef.current = window.setTimeout(() => setJustExported(false), EXPORT_DONE_INDICATOR_MS);
  }

  function handleFileSelect(file: File): void {
    setImportFileError(null);
    setImportResult(null);

    const sizeCheck = validateImportFile(file);
    if (!sizeCheck.ok) {
      setImportFileError("ファイルサイズが20MBを超えています。既存のデータは変更されていません。");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(reader.result));
      } catch {
        setImportFileError("JSON形式として不正なファイルです。既存のデータは変更されていません。");
        return;
      }

      const validation = validateImportedData(parsed);
      if (!validation.ok) {
        setImportFileError(
          `本ツールの形式と一致しないファイルです(${validation.reason})。既存のデータは変更されていません。`,
        );
        return;
      }

      setPendingImportData(validation.data);
    };
    reader.readAsText(file);
  }

  function handleConfirmImport(): void {
    if (!pendingImportData) return;
    importAttemptRef.current = { beforeClassGroups: state.classGroups };
    dispatch(importReplace({ data: pendingImportData }));
    setPendingImportData(null);
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>設定</h1>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>エクスポート/インポート</h2>
        <p className={styles.sectionDescription}>
          全データ(APIキーを除く)をJSONファイルとしてバックアップ・復元します。
        </p>

        <Banner variant="info">
          <span>ブラウザのキャッシュ・サイトデータを削除するとデータは復元できません</span>
          <br />
          <span>
            iOS Safari等では長期間アクセスがない場合、ブラウザの仕様でデータが自動的に削除されることがあります
          </span>
        </Banner>

        <section className={styles.card}>
          <h3 className={styles.cardTitle}>エクスポート</h3>
          <div className={styles.exportRow}>
            <p className={styles.exportDescription}>
              クラス・生徒・時間割マスタ・起算日・週次時間割の変更・メモ・所感をJSONファイルとしてダウンロードします(APIキーは含まれません)。
            </p>
            <div className={styles.exportActions}>
              <Button variant="primary" onClick={handleExport}>
                エクスポート
              </Button>
              {justExported ? <span className={styles.successText}>ダウンロードしました</span> : null}
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <h3 className={styles.cardTitle}>インポート</h3>
          <p className={styles.cardDescription}>
            本ツールから出力されたJSONファイルを選択すると、現在のデータをすべて置き換えます。
          </p>
          <FileInput accept=".json" onSelect={handleFileSelect} />
          {importFileError ? <ErrorMessage message={importFileError} /> : null}
          {importResult?.ok === true ? (
            <p className={styles.successText}>
              インポートが完了しました。現在のデータはファイルの内容で置き換わりました。
            </p>
          ) : null}
          {importResult?.ok === false ? <ErrorMessage message={importResult.message} /> : null}
        </section>
      </section>

      <ConfirmDialog
        open={pendingImportData !== null}
        title="現在のデータは失われます"
        message="選択したファイルの内容で、現在ブラウザに保存されているすべてのデータが置き換わります。続行しますか?"
        confirmLabel="続行する"
        danger
        onConfirm={handleConfirmImport}
        onCancel={() => setPendingImportData(null)}
      />
    </div>
  );
}
