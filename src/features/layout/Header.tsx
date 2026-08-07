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
      <Nav currentScreen={currentScreen} onNavigate={onNavigate} className={styles.nav} />
    </header>
  );
}
