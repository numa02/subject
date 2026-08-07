import type { ISODate, ISODateTime } from "../types/entities";

export function shouldShowDailyBackupReminder(params: {
  today: ISODate;
  lastExportedAt: ISODateTime | null;
  reminderDismissedDate: ISODate | null;
}): boolean {
  const { today, lastExportedAt, reminderDismissedDate } = params;

  const exportedToday = lastExportedAt !== null && lastExportedAt.slice(0, 10) === today;
  if (exportedToday) {
    return false;
  }

  if (reminderDismissedDate === today) {
    return false;
  }

  return true;
}
