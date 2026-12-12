import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Download, FileJson, FileSpreadsheet, Trash2, Upload } from 'lucide-react';
import { PageHeader } from '@/components/settings/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  clearAllData,
  importBackup,
  setMeta,
  importCsvRows,
  listRecurringRules,
  listCategories,
  validateBackup,
  type Backup,
} from '@/db/repo';
import { db } from '@/db/db';
import { runSubscriptions } from '@/db/subscriptions';
import { parseTransactionsCSV, serializeTransactionsCSV, type CsvParseResult } from '@/lib/csv';
import { downloadText } from '@/lib/download';
import { todayISO } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useTranslation } from 'react-i18next';
import { Switch } from '@/components/ui/switch';
import { LAST_BACKUP_KEY, REMIND_OFF_KEY } from '@/lib/backup';
import { formatDay } from '@/lib/dates';
import { GoogleDriveCard } from '@/components/settings/GoogleDriveCard';
import { useBackupNow, useBackupReminderOff, useLastBackup } from '@/hooks/useBackup';

function ActionRow({
  icon: Icon,
  title,
  desc,
  onClick,
  disabled,
}: {
  icon: typeof Download;
  title: string;
  desc: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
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

function errorKey(e: unknown): string {
  if (e instanceof Error && e.message === 'NEWER_BACKUP') return 'data.newerBackup';
  return 'data.invalidFile';
}

export function DataPage() {
  const { t } = useTranslation();
  const jsonInput = useRef<HTMLInputElement>(null);
  const csvInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<Backup | null>(null);
  const [csvPreview, setCsvPreview] = useState<CsvParseResult | null>(null);
  const [clearStep, setClearStep] = useState<0 | 1 | 2>(0);
  const [confirmWord, setConfirmWord] = useState('');

  const withBusy = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      console.error(e);
      toast.error(t(errorKey(e)));
    } finally {
      setBusy(false);
    }
  };

  const backupNow = useBackupNow();
  const lastBackup = useLastBackup();
  const remindOff = useBackupReminderOff();
  const exportJson = () => withBusy(async () => void (await backupNow()));

  const exportCsv = () =>
    withBusy(async () => {
      const [txs, cats, bills] = await Promise.all([
        db.transactions.toArray(),
        listCategories(),
        listRecurringRules(),
      ]);
      // BOM so spreadsheet apps detect UTF-8 Thai text.
      downloadText(
        `my-expense-${todayISO()}.csv`,
        '﻿' + serializeTransactionsCSV(txs, cats, bills),
        'text/csv',
      );
      toast.success(t('data.exported'));
    });

  const onJsonFile = (file: File | undefined) =>
    file &&
    withBusy(async () => {
      setPendingBackup(validateBackup(JSON.parse(await file.text())));
    });

  const onCsvFile = (file: File | undefined) =>
    file &&
    withBusy(async () => {
      const result = parseTransactionsCSV(await file.text(), await listCategories());
      if (result.rows.length === 0 && result.bills.length === 0) {
        toast.error(t('data.csvEmpty'));
        return;
      }
      setCsvPreview(result);
    });

  return (
    <div className="space-y-4">
      <PageHeader title={t('data.title')} backTo="/settings" />

      <Card className="p-0">
        <CardTitle className="px-4 pt-3">{t('data.backup')}</CardTitle>
        <p className="px-4 pt-1 text-sm text-muted-foreground" data-testid="last-backup">
          {lastBackup
            ? t('data.lastBackup', { date: formatDay(lastBackup) })
            : t('data.neverBackedUp')}
        </p>
        <ul className="space-y-1 py-1">
          <ActionRow
            icon={FileJson}
            title={t('data.exportJson')}
            desc={t('data.exportJsonDesc')}
            onClick={() => void exportJson()}
            disabled={busy}
          />
          <ActionRow
            icon={Upload}
            title={t('data.importJson')}
            desc={t('data.importJsonDesc')}
            onClick={() => jsonInput.current?.click()}
            disabled={busy}
          />
        </ul>
        <div className="flex items-center justify-between gap-4 px-4 pt-1 pb-3">
          <div className="min-w-0 space-y-1">
            <Label htmlFor="remind-backup">{t('data.remind')}</Label>
            <p className="text-sm text-muted-foreground">{t('data.remindDesc')}</p>
          </div>
          <Switch
            id="remind-backup"
            checked={!remindOff}
            onCheckedChange={(v) => void setMeta(REMIND_OFF_KEY, !v)}
          />
        </div>
      </Card>

      <GoogleDriveCard onRestore={setPendingBackup} />

      <Card className="p-0">
        <CardTitle className="px-4 pt-3">{t('data.csv')}</CardTitle>
        <ul className="space-y-1 py-1">
          <ActionRow
            icon={FileSpreadsheet}
            title={t('data.exportCsv')}
            desc={t('data.exportCsvDesc')}
            onClick={() => void exportCsv()}
            disabled={busy}
          />
          <ActionRow
            icon={Upload}
            title={t('data.importCsv')}
            desc={t('data.importCsvDesc')}
            onClick={() => csvInput.current?.click()}
            disabled={busy}
          />
        </ul>
      </Card>

      <Card className="p-0">
        <CardTitle className="px-4 pt-3 text-destructive">{t('data.danger')}</CardTitle>
        <ul>
          <ActionRow
            icon={Trash2}
            title={t('data.clearAll')}
            desc={t('data.clearAllDesc')}
            onClick={() => setClearStep(1)}
            disabled={busy}
          />
        </ul>
      </Card>

      {busy && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          {t('data.working')}
        </p>
      )}

      <input
        ref={jsonInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label={t('data.importJson')}
        onChange={(e) => {
          void onJsonFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={csvInput}
        type="file"
        accept="text/csv,.csv"
        className="hidden"
        aria-label={t('data.importCsv')}
        onChange={(e) => {
          void onCsvFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Replace all data with backup */}
      <AlertDialog open={!!pendingBackup} onOpenChange={(o) => !o && setPendingBackup(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('data.replaceTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('data.replaceDesc', { count: pendingBackup?.data.transactions.length ?? 0 })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              destructive
              onClick={() => {
                const b = pendingBackup;
                if (b)
                  void withBusy(async () => {
                    await importBackup(b);
                    // The data now equals a backup file, so there is nothing new to save.
                    await setMeta(LAST_BACKUP_KEY, todayISO());
                    toast.success(t('data.imported'));
                  });
              }}
            >
              {t('data.replaceConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* CSV preview */}
      <Dialog open={!!csvPreview} onOpenChange={(o) => !o && setCsvPreview(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('data.csvPreview')}</DialogTitle>
            <DialogDescription>
              {csvPreview && t('data.csvFound', { count: csvPreview.rows.length })}
            </DialogDescription>
          </DialogHeader>
          {csvPreview && (
            <>
              <div className="max-h-72 overflow-auto rounded-lg bg-muted/40">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-muted">
                    <tr>
                      <th scope="col" className="px-2 py-2 text-left font-medium">
                        {t('data.colDate')}
                      </th>
                      <th scope="col" className="px-2 py-2 text-right font-medium">
                        {t('data.colAmount')}
                      </th>
                      <th scope="col" className="px-2 py-2 text-left font-medium">
                        {t('data.colTitle')}
                      </th>
                      <th scope="col" className="px-2 py-2 text-left font-medium">
                        {t('data.colCategory')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="[&_tr:nth-child(even)]:bg-muted/60">
                    {csvPreview.rows.slice(0, 10).map((r) => (
                      <tr key={r.line}>
                        <td className="px-2 py-1.5 whitespace-nowrap tabular">{r.date}</td>
                        <td className="px-2 py-1.5 text-right whitespace-nowrap tabular">
                          {formatMoney(r.amount)}
                        </td>
                        <td className="max-w-32 truncate px-2 py-1.5">{r.title}</td>
                        <td className="px-2 py-1.5 text-muted-foreground">{r.category}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {csvPreview.bills.length > 0 && (
                <p className="text-sm" data-testid="csv-bills">
                  {t('data.csvBills', { count: csvPreview.bills.length })}
                </p>
              )}
              {csvPreview.errors.length > 0 && (
                <p className="text-sm text-destructive">
                  {t('data.csvErrors', { count: csvPreview.errors.length })}
                </p>
              )}
            </>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCsvPreview(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              disabled={busy}
              onClick={() => {
                const p = csvPreview;
                if (!p) return;
                void withBusy(async () => {
                  const added = await importCsvRows(p.rows, p.bills);
                  // Record anything that fell due since the file was made.
                  await runSubscriptions(db);
                  setCsvPreview(null);
                  toast.success(t('data.csvImported', { count: added.items }));
                  if (added.bills > 0) {
                    toast.success(t('data.csvBillsImported', { count: added.bills }));
                  }
                });
              }}
            >
              {csvPreview &&
                t('data.csvImportConfirm', {
                  count: csvPreview.rows.length + csvPreview.bills.length,
                })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clear all: double confirm */}
      <AlertDialog open={clearStep === 1} onOpenChange={(o) => !o && setClearStep(0)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('data.clearTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('data.clearDesc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              destructive
              onClick={(e) => {
                e.preventDefault();
                setConfirmWord('');
                setClearStep(2);
              }}
            >
              {t('data.clearContinue')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={clearStep === 2} onOpenChange={(o) => !o && setClearStep(0)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('data.clearTitle2')}</AlertDialogTitle>
            <AlertDialogDescription>{t('data.clearDesc2')}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="confirm-word" className="sr-only">
              {t('data.clearDesc2')}
            </Label>
            <Input
              id="confirm-word"
              value={confirmWord}
              onChange={(e) => setConfirmWord(e.target.value)}
              autoComplete="off"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              destructive
              disabled={confirmWord.trim() !== t('data.clearWord')}
              onClick={() =>
                void withBusy(async () => {
                  await clearAllData();
                  toast.success(t('data.cleared'));
                })
              }
            >
              {t('data.clearConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
