import { Banner } from "../../components/Banner";
import { Button } from "../../components/Button";

export interface ReminderBannerProps {
  visible: boolean;
  onDismiss: () => void;
  // components.mdのReminderBanner props表(design.md 5.4節)には無いが、
  // screens.mdの「今すぐバックアップ」ボタン要件を満たすために追加
  onBackupNow: () => void;
}

export function ReminderBanner({ visible, onDismiss, onBackupNow }: ReminderBannerProps) {
  if (!visible) {
    return null;
  }

  return (
    <Banner variant="info" dismissible onDismiss={onDismiss}>
      本日のデータをまだエクスポートしていません。
      <Button variant="text" size="sm" onClick={onBackupNow}>
        今すぐバックアップ
      </Button>
    </Banner>
  );
}
