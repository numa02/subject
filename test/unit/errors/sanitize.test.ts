import { describe, expect, it } from "vitest";
import { sanitizeErrorMessage } from "../../../src/errors/sanitize";

describe("sanitizeErrorMessage", () => {
  it("strips the query string from a URL containing an API key", () => {
    const message =
      "Failed to fetch https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=AIzaSyABC123DEF456 (400)";

    const result = sanitizeErrorMessage(message);

    expect(result).not.toContain("AIzaSyABC123DEF456");
    expect(result).not.toContain("?key=");
    expect(result).toContain("https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent");
  });

  it("redacts a standalone key= assignment pattern", () => {
    const result = sanitizeErrorMessage("request failed: key=AIzaSyABC123DEF456&foo=bar");

    expect(result).not.toContain("AIzaSyABC123DEF456");
    expect(result).toContain("key=[redacted]");
  });

  it("redacts an Authorization: Bearer header value", () => {
    const result = sanitizeErrorMessage("Authorization: Bearer sk-proj-abc123def456");

    expect(result).not.toContain("sk-proj-abc123def456");
  });

  it("redacts an x-api-key header value", () => {
    const result = sanitizeErrorMessage("x-api-key: sk-ant-abc123def456");

    expect(result).not.toContain("sk-ant-abc123def456");
  });

  it("leaves messages without sensitive content unchanged", () => {
    const message = "ネットワークエラーが発生しました";

    expect(sanitizeErrorMessage(message)).toBe(message);
  });
});
