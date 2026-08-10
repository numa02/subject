import { describe, expect, it } from "vitest";
import { resolveBulkClassGroupId } from "../../../../src/features/timetable/timetableMasterHelpers";
import type { ClassGroup } from "../../../../src/types/entities";

function makeClassGroup(id: string, displayName: string): ClassGroup {
  return { id, grade: 3, classNumber: 1, displayName, createdAt: "2026-01-01T00:00:00.000Z" };
}

describe("resolveBulkClassGroupId", () => {
  const classA = makeClassGroup("class-a", "3年1組");
  const classB = makeClassGroup("class-b", "3年2組");
  const classC = makeClassGroup("class-c", "3年3組");

  it("returns the first class group when no cells have a classGroupId set", () => {
    expect(resolveBulkClassGroupId(["", "", ""], [classA, classB, classC])).toBe("class-a");
  });

  it("returns the first class group when there are no class groups either", () => {
    expect(resolveBulkClassGroupId([], [])).toBe("");
  });

  it("returns the most common classGroupId among the cells", () => {
    expect(
      resolveBulkClassGroupId(
        ["class-b", "class-a", "class-b", "class-b", "class-a"],
        [classA, classB, classC],
      ),
    ).toBe("class-b");
  });

  it("breaks ties by classGroups order", () => {
    expect(resolveBulkClassGroupId(["class-c", "class-a"], [classA, classB, classC])).toBe("class-a");
  });

  it("ignores classGroupIds that no longer exist in classGroups", () => {
    expect(resolveBulkClassGroupId(["deleted-class", "deleted-class"], [classA, classB])).toBe("class-a");
  });
});
