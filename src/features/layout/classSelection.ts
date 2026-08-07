import type { ClassGroup } from "../../types/entities";

// 「選択中のクラス」はAppState/reducerを経由しないApp.tsxのローカルUI状態のため、
// domain/ではなくfeatures/layout/に置く(design.md 3.1節・tasks.md T-023補足参照)。
// currentIdが有効な(存在する)クラスならそのまま維持し、無効(未選択・削除済み等)なら
// 先頭のクラスにフォールバックする。クラスが1件も無ければnullを返す。
export function resolveSelectedClassGroupId(
  classGroups: ClassGroup[],
  currentId: string | null,
): string | null {
  if (classGroups.length === 0) {
    return null;
  }
  if (currentId !== null && classGroups.some((group) => group.id === currentId)) {
    return currentId;
  }
  return classGroups[0].id;
}
