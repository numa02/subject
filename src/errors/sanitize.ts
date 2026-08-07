interface RedactionRule {
  pattern: RegExp;
  replacement: string;
}

const REDACTION_RULES: RedactionRule[] = [
  // URLのクエリ文字列を丸ごと除去する(Geminiの?key=...等、APIキーがURLに含まれる方式への対策)
  { pattern: /(https?:\/\/[^\s?"']+)\?[^\s"']*/gi, replacement: "$1" },
  // "Bearer <token>" 形式の値を除去する
  { pattern: /\bBearer\s+\S+/gi, replacement: "Bearer [redacted]" },
  // "Authorization: ..." / "x-api-key: ..." ヘッダー値(行末まで)を除去する
  { pattern: /\b(authorization|x-api-key)(\s*:\s*)[^\n"']+/gi, replacement: "$1$2[redacted]" },
  // "key=..." / "apiKey=..." / "token=..." 等の代入パターンの値を除去する
  {
    pattern: /\b(api[_-]?key|apikey|key|token|secret)(\s*[:=]\s*)["']?[^\s&"',}]+/gi,
    replacement: "$1$2[redacted]",
  },
];

export function sanitizeErrorMessage(message: string): string {
  return REDACTION_RULES.reduce((acc, { pattern, replacement }) => acc.replace(pattern, replacement), message);
}
