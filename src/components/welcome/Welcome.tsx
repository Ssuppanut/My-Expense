import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Cloud, Smartphone, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CurrencyRow, LanguageRow } from '@/components/settings/LocalePickers';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Toaster } from '@/components/ui/sonner';
import { importBackup, setMeta, type Backup } from '@/db/repo';
import { useGoogleDrive } from '@/hooks/useGoogleDrive';
import { LAST_BACKUP_KEY } from '@/lib/backup';
import { todayISO } from '@/lib/dates';
import { markWelcomeDone } from '@/lib/welcome';

function Choice({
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
  testId: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className="flex w-full items-center gap-4 rounded-xl bg-card p-4 text-left transition-colors hover:bg-accent disabled:opacity-50"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary">
        <Icon className="size-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{title}</span>
        <span className="block text-sm text-muted-foreground">{desc}</span>
      </span>
    </button>
  );
}

/**
 * First run on a device with no data: pick the language and currency (both start from the
 * device), then keep the data on this device or connect Google Drive (restore the copy there,
 * if any). Either way the data stays on the device.
 */
export function Welcome() {
  const { t } = useTranslation();
  const drive = useGoogleDrive();
  const [found, setFound] = useState<Backup | null>(null);
  const [restoring, setRestoring] = useState(false);

  const onDrive = async () => {
    if (!(await drive.connect())) return;
    const backup = await drive.fetchBackup({ quietIfMissing: true });
    if (backup) {
      setFound(backup);
      return;
    }
    // Nothing on Drive yet (or it could not be read): start fresh, Drive stays connected.
    toast(t('welcome.noCopy'));
    markWelcomeDone();
  };

  const restore = async () => {
    if (!found) return;
    setRestoring(true);
    try {
      await importBackup(found);
      await setMeta(LAST_BACKUP_KEY, todayISO());
      markWelcomeDone();
      toast.success(t('data.imported'));
    } catch (e) {
      console.error(e);
      toast.error(t('data.invalidFile'));
      setRestoring(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-8">
      <div className="space-y-3 text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Wallet className="size-8" aria-hidden />
        </span>
        <h1 className="text-2xl font-bold">{t('welcome.title')}</h1>
      </div>

      {found ? (
        <section aria-labelledby="found-title" className="space-y-3" data-testid="welcome-found">
          <h2 id="found-title" className="text-center font-semibold">
            {t('welcome.found', { count: found.data.transactions.length })}
          </h2>
          <Button size="lg" className="w-full" disabled={restoring} onClick={() => void restore()}>
            {t('welcome.restore')}
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="w-full"
            disabled={restoring}
            onClick={markWelcomeDone}
          >
            {t('welcome.startFresh')}
          </Button>
        </section>
      ) : (
        <div className="space-y-3">
          <Card
            className="mb-6 divide-y divide-border overflow-clip p-0"
            data-testid="welcome-locale"
          >
            <LanguageRow showActive />
            <CurrencyRow showActive />
          </Card>
          <h2 className="text-center text-muted-foreground">{t('welcome.subtitle')}</h2>
          <Choice
            icon={Smartphone}
            title={t('welcome.device')}
            desc={t('welcome.deviceDesc')}
            onClick={markWelcomeDone}
            disabled={drive.busy}
            testId="welcome-device"
          />
          <Choice
            icon={Cloud}
            title={t('welcome.drive')}
            desc={t('welcome.driveDesc')}
            onClick={() => void onDrive()}
            disabled={drive.busy}
            testId="welcome-drive"
          />
          <p className="px-2 pt-1 text-center text-sm text-muted-foreground">
            {t('welcome.later')}
          </p>
          <p className="text-center text-sm">
            <Link to="/privacy" className="text-muted-foreground underline underline-offset-4">
              {t('privacy.link')}
            </Link>
          </p>
        </div>
      )}
      <Toaster />
    </main>
  );
}
