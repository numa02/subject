import { describe, expect, it } from "vitest";
import { resolveSelectedClassGroupId } from "../../../../src/features/layout/classSelection";
import type { ClassGroup } from "../../../../src/types/entities";

function makeClassGroup(id: string): ClassGroup {
  return { id, grade: 1, classNumber: 1, displayName: id, createdAt: "2026-08-07T00:00:00.000Z" };
}

describe("resolveSelectedClassGroupId", () => {
  it("returns null when there are no class groups", () => {
    expect(resolveSelectedClassGroupId([], null)).toBeNull();
    expect(resolveSelectedClassGroupId([], "class-1")).toBeNull();
  });

  it("keeps the current selection when it still exists", () => {
    const groups = [makeClassGroup("class-1"), makeClassGroup("class-2")];

    expect(resolveSelectedClassGroupId(groups, "class-2")).toBe("class-2");
  });

  it("falls back to the first class group when nothing is selected yet", () => {
    const groups = [makeClassGroup("class-1"), makeClassGroup("class-2")];

    expect(resolveSelectedClassGroupId(groups, null)).toBe("class-1");
  });

  it("falls back to the first class group when the current selection no longer exists", () => {
    const groups = [makeClassGroup("class-1"), makeClassGroup("class-2")];

    expect(resolveSelectedClassGroupId(groups, "deleted-class")).toBe("class-1");
  });
});
