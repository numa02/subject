import type { ScreenId } from "../../types/screen";
import styles from "./Nav.module.css";

interface NavItem {
  screenId: ScreenId;
  label: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

// screens.md「全体レイアウト」: 8画面を「時間割」「メモ・所感」「管理」にグルーピングして提示する。
// エクスポート/インポート(F10)は独立画面ではなく「設定」画面の一部。バックアップ促し・保存エラーバナーからも
// 同じ「設定」画面(screenId: "settings")へ遷移する
const NAV_GROUPS: NavGroup[] = [
  {
    label: "時間割",
    items: [
      { screenId: "weeklyTimetable", label: "週次時間割" },
      { screenId: "timetableMaster", label: "時間割マスタ設定" },
    ],
  },
  {
    label: "メモ・所感",
    items: [
      { screenId: "lessonLog", label: "授業記録" },
      { screenId: "studentMemoList", label: "生徒別メモ一覧" },
      { screenId: "commentGeneration", label: "所感生成" },
    ],
  },
  {
    label: "管理",
    items: [
      { screenId: "classManagement", label: "クラス管理" },
      { screenId: "studentRoster", label: "生徒名簿" },
      { screenId: "settings", label: "設定" },
    ],
  },
];

export interface NavProps {
  currentScreen: ScreenId;
  onNavigate: (screenId: ScreenId) => void;
  className?: string;
}

export function Nav({ currentScreen, onNavigate, className }: NavProps) {
  return (
    <nav
      className={[styles.nav, className].filter(Boolean).join(" ")}
      aria-label="主要ナビゲーション"
    >
      {NAV_GROUPS.map((group) => (
        <div className={styles.group} key={group.label}>
          <span className={styles.groupLabel}>{group.label}</span>
          <div className={styles.groupItems}>
            {group.items.map((item) => {
              const isActive = item.screenId === currentScreen;
              return (
                <button
                  key={item.screenId}
                  type="button"
                  className={[styles.item, isActive ? styles.active : null]
                    .filter(Boolean)
                    .join(" ")}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onNavigate(item.screenId)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
