import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { db } from '@/db/db';
import { exportBackup, setMeta } from '@/db/repo';
import {
  LAST_BACKUP_KEY,
  REMIND_OFF_KEY,
  SNOOZE_KEY,
  saveBackupFile,
  shouldRemindBackup,
  snoozeUntil,
} from '@/lib/backup';
import { todayISO } from '@/lib/dates';
import { useMeta } from './useData';

/** Save a backup file (share sheet on phones, download elsewhere) and remember the day. */
export function useBackupNow() {
  const { t } = useTranslation();
  return useCallback(async (): Promise<boolean> => {
    try {
      const today = todayISO();
      const backup = await exportBackup();
      const result = await saveBackupFile(
        `my-expense-backup-${today}.json`,
        JSON.stringify(backup, null, 2),
      );
      if (result === 'cancelled') return false;
      await setMeta(LAST_BACKUP_KEY, today);
      toast.success(t('data.exported'));
      return true;
    } catch (e) {
      console.error(e);
      toast.error(t('data.exportFailed'));
      return false;
    }
  }, [t]);
}

export function useLastBackup(): string | undefined {
  return useMeta<string>(LAST_BACKUP_KEY);
}

export function useBackupReminderOff(): boolean {
  return useMeta<boolean>(REMIND_OFF_KEY) === true;
}

/** Whether to show the backup reminder, and how to hide it for a while. */
export function useBackupReminder(): { show: boolean; snooze: () => Promise<void> } {
  const txCount = useLiveQuery(() => db.transactions.count(), []);
  const lastBackup = useLastBackup();
  const snoozedUntil = useMeta<string>(SNOOZE_KEY);
  const off = useBackupReminderOff();
  // Wait for the first read, so the card does not flash in and out.
  const ready = useLiveQuery(
    async () => {
      await db.meta.get(LAST_BACKUP_KEY);
      return true;
    },
    [],
    false,
  );
  const today = todayISO();
  const show =
    !!ready &&
    txCount !== undefined &&
    shouldRemindBackup({ txCount, lastBackup, snoozedUntil, off, today });
  return { show, snooze: () => setMeta(SNOOZE_KEY, snoozeUntil(today)) };
}
