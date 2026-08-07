import { useId, useState } from "react";
import { Button } from "../../components/Button";
import { Select } from "../../components/Select";
import type { ClassGroup } from "../../types/entities";
import type { ScreenId } from "../../types/screen";
import { Nav } from "./Nav";
import styles from "./Header.module.css";

export interface HeaderProps {
  classGroups: ClassGroup[];
  selectedClassGroupId: string | null;
  currentScreen: ScreenId;
  onSelectClassGroup: (classGroupId: string) => void;
  onCreateClassGroup: () => void;
  onNavigate: (screenId: ScreenId) => void;
}

export function Header({
  classGroups,
  selectedClassGroupId,
  currentScreen,
  onSelectClassGroup,
  onCreateClassGroup,
  onNavigate,
}: HeaderProps) {
  const hasClassGroups = classGroups.length > 0;
  const [menuOpen, setMenuOpen] = useState(false);
  const navMenuId = useId();

  function handleNavigate(screenId: ScreenId): void {
    onNavigate(screenId);
    setMenuOpen(false);
  }

  return (
    <header className={styles.header}>
      <div className={styles.classSwitcher}>
        {hasClassGroups ? (
          <Select
            aria-label="クラス切替"
            value={selectedClassGroupId ?? ""}
            onChange={onSelectClassGroup}
            options={classGroups.map((group) => ({
              label: group.displayName,
              value: group.id,
            }))}
          />
        ) : (
          <div className={styles.emptyClassNotice}>
            <Select aria-label="クラス切替" value="" onChange={() => {}} options={[]} />
            <span className={styles.emptyClassMessage}>クラスを作成してください</span>
            <Button variant="secondary" size="sm" onClick={onCreateClassGroup}>
              クラスを作成
            </Button>
          </div>
        )}
      </div>

      <button
        type="button"
        className={styles.menuToggle}
        aria-expanded={menuOpen}
        aria-controls={navMenuId}
        aria-label={menuOpen ? "メニューを閉じる" : "メニューを開く"}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className={styles.menuIcon}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M2 5.5a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 5.5Zm0 4.5a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 10Zm.75 3.75a.75.75 0 0 0 0 1.5h14.5a.75.75 0 0 0 0-1.5H2.75Z"
          />
        </svg>
      </button>

      <div
        id={navMenuId}
        className={[styles.navWrapper, menuOpen ? styles.navWrapperOpen : null]
          .filter(Boolean)
          .join(" ")}
      >
        <Nav currentScreen={currentScreen} onNavigate={handleNavigate} />
      </div>
    </header>
  );
}
