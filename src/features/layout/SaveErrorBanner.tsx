import { Banner } from "../../components/Banner";
import { Button } from "../../components/Button";
import { getErrorMessage } from "../../errors/errorMessages";
import type { SaveResult } from "../../storage/localStorageRepository";

export interface SaveErrorBannerProps {
  // storage/localStorageRepository.ts の SaveResult.error をそのまま受け取る
  errorCode: (SaveResult & { ok: false })["error"] | null;
  onGoToBackup: () => void;
}

// errors/AppError.ts のコード(errors/errorMessages.tsのキー)への変換
function toAppErrorCode(errorCode: (SaveResult & { ok: false })["error"]): string {
  return `storage/${errorCode}`;
}

// F13: 保存容量超過時のグローバルエラーバナー。dismissible/onDismissを持たないpersistent表示
// (screens.mdの状態一覧: error/persistent)
export function SaveErrorBanner({ errorCode, onGoToBackup }: SaveErrorBannerProps) {
  if (errorCode === null) {
    return null;
  }

  return (
    <Banner variant="error">
      {getErrorMessage(toAppErrorCode(errorCode))}
      <Button variant="text" size="sm" onClick={onGoToBackup}>
        エクスポート画面へ
      </Button>
    </Banner>
  );
}
