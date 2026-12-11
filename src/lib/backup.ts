import { addDaysISO, daysBetween } from '@/lib/dates';
import { downloadText } from '@/lib/download';

/** meta keys: day of the last backup, day until which the reminder is hidden, reminder off */
export const LAST_BACKUP_KEY = 'lastBackupDate';
export const SNOOZE_KEY = 'backupSnoozeUntil';
export const REMIND_OFF_KEY = 'backupRemindOff';

/** The reminder shows when the last backup is at least this many days old (or there is none). */
export const REMIND_AFTER_DAYS = 30;
/** "Later" hides the reminder for this many days. */
export const SNOOZE_DAYS = 7;
/** Below this many items there is little to lose, so no reminder yet. */
export const MIN_ITEMS = 5;

export interface ReminderInput {
  txCount: number;
  lastBackup?: string;
  snoozedUntil?: string;
  off?: boolean;
  today: string;
}

export function shouldRemindBackup({
  txCount,
  lastBackup,
  snoozedUntil,
  off,
  today,
}: ReminderInput): boolean {
  if (off || txCount < MIN_ITEMS) return false;
  if (snoozedUntil && today < snoozedUntil) return false;
  return !lastBackup || daysBetween(lastBackup, today) >= REMIND_AFTER_DAYS;
}

export const snoozeUntil = (today: string): string => addDaysISO(today, SNOOZE_DAYS);

export type SaveResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Save a backup file. On a phone or tablet (touch screen) with file sharing, open the system
 * share sheet so it can go to Files, iCloud Drive or Google Drive. Otherwise download it.
 */
export async function saveBackupFile(filename: string, json: string): Promise<SaveResult> {
  const nav = typeof navigator === 'undefined' ? undefined : navigator;
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  if (nav && touch && typeof nav.share === 'function' && typeof nav.canShare === 'function') {
    const file = new File([json], filename, { type: 'application/json' });
    if (nav.canShare({ files: [file] })) {
      try {
        await nav.share({ files: [file], title: filename });
        return 'shared';
      } catch (e) {
        // Closing the share sheet is not an error. Anything else falls back to a download.
        if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      }
    }
  }
  downloadText(filename, json, 'application/json');
  return 'downloaded';
}
