import { Link } from 'react-router';
import { Cloud, CloudDownload, CloudUpload, Link2Off } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle } from '@/components/ui/card';
import { formatDay, toISODate } from '@/lib/dates';
import type { Backup } from '@/db/repo';
import { useGoogleDrive } from '@/hooks/useGoogleDrive';

function Row({
  icon: Icon,
  title,
  desc,
  onClick,
  disabled,
  testId,
}: {
  icon: typeof Cloud;
  title: string;
  desc: string;
  onClick: () => void;
  disabled?: boolean;
  testId?: string;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        data-testid={testId}
        className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-accent disabled:opacity-50"
      >
        <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{title}</span>
          <span className="block text-sm text-muted-foreground">{desc}</span>
        </span>
      </button>
    </li>
  );
}

/** Optional: keep a copy of the backup in the user's own Google Drive. */
export function GoogleDriveCard({ onRestore }: { onRestore: (backup: Backup) => void }) {
  const { t } = useTranslation();
  const drive = useGoogleDrive();
  const driveDay = drive.lastBackup ? toISODate(new Date(drive.lastBackup)) : undefined;

  return (
    <Card className="p-0" aria-labelledby="drive-title">
      <CardTitle id="drive-title" className="px-4 pt-3">
        {t('data.driveTitle')}
      </CardTitle>
      <p className="px-4 pt-1 text-sm text-muted-foreground">
        {t('data.driveIntro')}{' '}
        <Link to="/privacy" className="underline underline-offset-4">
          {t('privacy.link')}
        </Link>
      </p>
      {drive.connected && (
        <p className="px-4 pt-2 text-sm font-medium" data-testid="drive-status">
          {driveDay
            ? t('data.driveLast', { date: formatDay(driveDay) })
            : t('data.driveConnectedNoCopy')}
        </p>
      )}
      <ul className="space-y-1 py-1">
        {drive.connected ? (
          <>
            <Row
              icon={CloudUpload}
              title={t('data.driveBackup')}
              desc={t('data.driveBackupDesc')}
              onClick={() => void drive.backupNow()}
              disabled={drive.busy}
              testId="drive-backup"
            />
            <Row
              icon={CloudDownload}
              title={t('data.driveRestore')}
              desc={t('data.driveRestoreDesc')}
              onClick={() =>
                void drive.fetchBackup().then((b) => {
                  if (b) onRestore(b);
                })
              }
              disabled={drive.busy}
              testId="drive-restore"
            />
            <Row
              icon={Link2Off}
              title={t('data.driveDisconnect')}
              desc={t('data.driveDisconnectDesc')}
              onClick={() => void drive.disconnect()}
              disabled={drive.busy}
              testId="drive-disconnect"
            />
          </>
        ) : (
          <Row
            icon={Cloud}
            title={t('data.driveConnect')}
            desc={t('data.driveConnectDesc')}
            onClick={() => void drive.connect()}
            disabled={drive.busy}
            testId="drive-connect"
          />
        )}
      </ul>
    </Card>
  );
}
