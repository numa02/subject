const ERROR_MESSAGES: Record<string, string> = {
  "storage/quota-exceeded":
    "保存容量の上限に達したため、保存できませんでした。エクスポートしてデータを整理してください。",
  "storage/unknown": "データの保存中に問題が発生しました。時間をおいて再度お試しください。",
  "import/invalid-format": "ファイルの形式が正しくないため、インポートできませんでした。",
  "import/too-large": "ファイルサイズが上限(20MB)を超えているため、インポートできませんでした。",
};

const DEFAULT_ERROR_MESSAGE = "予期しないエラーが発生しました。";

export function getErrorMessage(code: string): string {
  return ERROR_MESSAGES[code] ?? DEFAULT_ERROR_MESSAGE;
}
