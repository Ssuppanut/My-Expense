import { useCallback, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { exportBackup, setMeta, validateBackup, type Backup } from '@/db/repo';
import { LAST_BACKUP_KEY } from '@/lib/backup';
import { todayISO } from '@/lib/dates';
import {
  DriveError,
  connectDrive,
  disconnectDrive,
  downloadBackup,
  isDriveConnected,
  lastDriveBackup,
  subscribeDrive,
  uploadBackup,
} from '@/lib/googleDrive';

const ERROR_KEYS: Record<string, string> = {
  denied: 'data.driveErrDenied',
  offline: 'data.driveErrOffline',
  unavailable: 'data.driveErrUnavailable',
  failed: 'data.driveErrFailed',
};

/** Connection state and actions for the optional Google Drive backup. */
export function useGoogleDrive() {
  const { t } = useTranslation();
  const connected = useSyncExternalStore(subscribeDrive, isDriveConnected, () => false);
  const lastBackup = useSyncExternalStore(subscribeDrive, lastDriveBackup, () => undefined);
  const [busy, setBusy] = useState(false);

  /** Run a Drive action: closing the Google popup is silent, other failures show a message. */
  const run = useCallback(
    async <T>(fn: () => Promise<T>): Promise<T | undefined> => {
      setBusy(true);
      try {
        return await fn();
      } catch (e) {
        if (e instanceof DriveError) {
          if (e.code !== 'cancelled') toast.error(t(ERROR_KEYS[e.code] ?? 'data.driveErrFailed'));
        } else {
          console.error(e);
          toast.error(t('data.driveErrFailed'));
        }
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [t],
  );

  /** Resolves to true when connected, false when cancelled or failed. */
  const connect = useCallback(
    async (): Promise<boolean> =>
      (await run(async () => {
        await connectDrive();
        toast.success(t('data.driveConnectedToast'));
        return true;
      })) === true,
    [run, t],
  );

  const backupNow = useCallback(
    () =>
      run(async () => {
        const backup = await exportBackup();
        await uploadBackup(JSON.stringify(backup));
        await setMeta(LAST_BACKUP_KEY, todayISO());
        toast.success(t('data.driveSaved'));
      }),
    [run, t],
  );

  /** Fetch the copy on Drive. Resolves to the validated backup, ready for the replace dialog. */
  const fetchBackup = useCallback(
    (opts: { quietIfMissing?: boolean } = {}) =>
      run(async (): Promise<Backup | undefined> => {
        const found = await downloadBackup();
        if (!found) {
          if (!opts.quietIfMissing) toast.error(t('data.driveNoCopy'));
          return undefined;
        }
        try {
          return validateBackup(JSON.parse(found.text));
        } catch (e) {
          toast.error(
            t(
              e instanceof Error && e.message === 'NEWER_BACKUP'
                ? 'data.newerBackup'
                : 'data.invalidFile',
            ),
          );
          return undefined;
        }
      }),
    [run, t],
  );

  const disconnect = useCallback(
    () =>
      run(async () => {
        await disconnectDrive();
        toast.success(t('data.driveDisconnectedToast'));
      }),
    [run, t],
  );

  return { connected, lastBackup, busy, connect, backupNow, fetchBackup, disconnect };
}
