import type { ClassGroup } from "../../types/entities";

// 教科担任制モード→一括モードへの切替時、および一括モードの初期表示に使う
// 画面上部クラス選択の解決ルール(screens.md「時間割マスタ設定画面」T-069bで決定):
// 現在マスごとに設定されているクラスのうち最も件数の多いものを採用する。
// 同数の場合はclassGroupsの並び順で先に来る方を優先する。1件も設定されていなければ先頭のクラスにする
export function resolveBulkClassGroupId(
  cellClassGroupIds: readonly string[],
  classGroups: readonly ClassGroup[],
): string {
  const counts = new Map<string, number>();
  for (const id of cellClassGroupIds) {
    if (id === "") continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  if (counts.size === 0) {
    return classGroups[0]?.id ?? "";
  }

  let bestId = "";
  let bestCount = 0;
  for (const classGroup of classGroups) {
    const count = counts.get(classGroup.id) ?? 0;
    if (count > bestCount) {
      bestCount = count;
      bestId = classGroup.id;
    }
  }

  // カウント対象の全classGroupIdが、現在のclassGroupsに1つも存在しない(削除済み等)場合のfallback
  if (bestCount === 0) {
    return classGroups[0]?.id ?? "";
  }

  return bestId;
}
