import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useBackupNow, useBackupReminder } from '@/hooks/useBackup';

/** Shown on the Summary page when the data has not been backed up for a while. */
export function BackupReminder() {
  const { t } = useTranslation();
  const { show, snooze } = useBackupReminder();
  const backupNow = useBackupNow();
  const [busy, setBusy] = useState(false);
  if (!show) return null;
  return (
    <Card aria-labelledby="backup-reminder-title" data-testid="backup-reminder">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 id="backup-reminder-title" className="font-semibold">
            {t('data.reminderTitle')}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{t('data.reminderBody')}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <Button variant="outline" className="flex-1" onClick={() => void snooze()}>
          {t('data.reminderLater')}
        </Button>
        <Button
          className="flex-1"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void backupNow().finally(() => setBusy(false));
          }}
        >
          {t('data.reminderNow')}
        </Button>
      </div>
    </Card>
  );
}
