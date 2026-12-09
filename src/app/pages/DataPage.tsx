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
  exportBackup,
  importBackup,
  importCsvRows,
  listCategories,
  validateBackup,
  type Backup,
} from '@/db/repo';
import { db } from '@/db/db';
import { parseTransactionsCSV, serializeTransactionsCSV, type CsvParseResult } from '@/lib/csv';
import { downloadText } from '@/lib/download';
import { todayISO } from '@/lib/dates';
import { formatTHB } from '@/lib/money';
import { strings } from '@/lib/strings';

const S = strings.data;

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

function errorText(e: unknown): string {
  if (e instanceof Error && e.message === 'NEWER_BACKUP') return S.newerBackup;
  return S.invalidFile;
}

export function DataPage() {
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
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const exportJson = () =>
    withBusy(async () => {
      const backup = await exportBackup();
      downloadText(
        `my-expense-backup-${todayISO()}.json`,
        JSON.stringify(backup, null, 2),
        'application/json',
      );
      toast.success(S.exported);
    });

  const exportCsv = () =>
    withBusy(async () => {
      const [txs, cats] = await Promise.all([db.transactions.toArray(), listCategories()]);
      // BOM so spreadsheet apps detect UTF-8 Thai text.
      downloadText(
        `my-expense-${todayISO()}.csv`,
        '﻿' + serializeTransactionsCSV(txs, cats),
        'text/csv',
      );
      toast.success(S.exported);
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
      if (result.rows.length === 0) {
        toast.error(S.csvEmpty);
        return;
      }
      setCsvPreview(result);
    });

  return (
    <div className="space-y-4">
      <PageHeader title={S.title} backTo="/settings" />

      <Card className="p-0">
        <CardTitle className="px-4 pt-3">{S.backup}</CardTitle>
        <ul className="divide-y">
          <ActionRow
            icon={FileJson}
            title={S.exportJson}
            desc={S.exportJsonDesc}
            onClick={() => void exportJson()}
            disabled={busy}
          />
          <ActionRow
            icon={Upload}
            title={S.importJson}
            desc={S.importJsonDesc}
            onClick={() => jsonInput.current?.click()}
            disabled={busy}
          />
        </ul>
      </Card>

      <Card className="p-0">
        <CardTitle className="px-4 pt-3">{S.csv}</CardTitle>
        <ul className="divide-y">
          <ActionRow
            icon={FileSpreadsheet}
            title={S.exportCsv}
            desc={S.exportCsvDesc}
            onClick={() => void exportCsv()}
            disabled={busy}
          />
          <ActionRow
            icon={Upload}
            title={S.importCsv}
            desc={S.importCsvDesc}
            onClick={() => csvInput.current?.click()}
            disabled={busy}
          />
        </ul>
      </Card>

      <Card className="border-destructive/40 p-0">
        <CardTitle className="px-4 pt-3 text-destructive">{S.danger}</CardTitle>
        <ul>
          <ActionRow
            icon={Trash2}
            title={S.clearAll}
            desc={S.clearAllDesc}
            onClick={() => setClearStep(1)}
            disabled={busy}
          />
        </ul>
      </Card>

      {busy && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          {S.working}
        </p>
      )}

      <input
        ref={jsonInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label={S.importJson}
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
        aria-label={S.importCsv}
        onChange={(e) => {
          void onCsvFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Replace all data with backup */}
      <AlertDialog open={!!pendingBackup} onOpenChange={(o) => !o && setPendingBackup(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{S.replaceTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {S.replaceDesc(pendingBackup?.data.transactions.length ?? 0)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{strings.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              destructive
              onClick={() => {
                const b = pendingBackup;
                if (b)
                  void withBusy(async () => {
                    await importBackup(b);
                    toast.success(S.imported);
                  });
              }}
            >
              {S.replaceConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* CSV preview */}
      <Dialog open={!!csvPreview} onOpenChange={(o) => !o && setCsvPreview(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{S.csvPreview}</DialogTitle>
            <DialogDescription>
              {csvPreview &&
                S.csvPreviewDesc(csvPreview.rows.length, csvPreview.newCategories.length)}
            </DialogDescription>
          </DialogHeader>
          {csvPreview && (
            <>
              <div className="max-h-72 overflow-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-muted">
                    <tr>
                      <th scope="col" className="px-2 py-2 text-left font-medium">
                        {S.colDate}
                      </th>
                      <th scope="col" className="px-2 py-2 text-right font-medium">
                        {S.colAmount}
                      </th>
                      <th scope="col" className="px-2 py-2 text-left font-medium">
                        {S.colCategory}
                      </th>
                      <th scope="col" className="px-2 py-2 text-left font-medium">
                        {S.colNote}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {csvPreview.rows.slice(0, 10).map((r) => (
                      <tr key={r.line}>
                        <td className="px-2 py-1.5 whitespace-nowrap tabular">{r.date}</td>
                        <td className="px-2 py-1.5 text-right whitespace-nowrap tabular">
                          {formatTHB(r.amount)}
                        </td>
                        <td className="px-2 py-1.5">{r.category}</td>
                        <td className="max-w-32 truncate px-2 py-1.5 text-muted-foreground">
                          {r.note}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {csvPreview.errors.length > 0 && (
                <p className="text-sm text-destructive">{S.csvErrors(csvPreview.errors.length)}</p>
              )}
            </>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCsvPreview(null)}>
              {strings.common.cancel}
            </Button>
            <Button
              disabled={busy}
              onClick={() => {
                const p = csvPreview;
                if (!p) return;
                void withBusy(async () => {
                  const n = await importCsvRows(p.rows);
                  setCsvPreview(null);
                  toast.success(S.csvImported(n));
                });
              }}
            >
              {csvPreview && S.csvImportConfirm(csvPreview.rows.length)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clear all: double confirm */}
      <AlertDialog open={clearStep === 1} onOpenChange={(o) => !o && setClearStep(0)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{S.clearTitle}</AlertDialogTitle>
            <AlertDialogDescription>{S.clearDesc}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{strings.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              destructive
              onClick={(e) => {
                e.preventDefault();
                setConfirmWord('');
                setClearStep(2);
              }}
            >
              {S.clearContinue}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={clearStep === 2} onOpenChange={(o) => !o && setClearStep(0)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{S.clearTitle2}</AlertDialogTitle>
            <AlertDialogDescription>{S.clearDesc2}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="confirm-word" className="sr-only">
              {S.clearDesc2}
            </Label>
            <Input
              id="confirm-word"
              value={confirmWord}
              onChange={(e) => setConfirmWord(e.target.value)}
              autoComplete="off"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{strings.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              destructive
              disabled={confirmWord.trim() !== S.clearWord}
              onClick={() =>
                void withBusy(async () => {
                  await clearAllData();
                  toast.success(S.cleared);
                })
              }
            >
              {S.clearConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
