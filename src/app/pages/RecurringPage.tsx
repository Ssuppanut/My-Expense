import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Plus, Repeat, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/settings/PageHeader';
import { RecurringFormDialog } from '@/components/settings/RecurringFormDialog';
import { CategoryIcon } from '@/components/CategoryIcon';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { EmptyState, LoadingState } from '@/components/ui/states';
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
import { useCategories } from '@/hooks/useData';
import { deleteRecurringRule, listRecurringRules, saveRecurringRule } from '@/db/repo';
import { runRecurring } from '@/db/recurring';
import { db } from '@/db/db';
import type { RecurringRule } from '@/db/types';
import { formatMonthShortTH } from '@/lib/dates';
import { formatTHB } from '@/lib/money';
import { strings } from '@/lib/strings';
import { cn } from '@/lib/utils';

export function RecurringPage() {
  const rules = useLiveQuery(listRecurringRules, []);
  const categories = useCategories();
  const [editing, setEditing] = useState<RecurringRule | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [deleting, setDeleting] = useState<RecurringRule | undefined>();

  const openForm = (r?: RecurringRule) => {
    setEditing(r);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const toggle = async (r: RecurringRule, active: boolean) => {
    await saveRecurringRule({ ...r, active });
    if (active) await runRecurring(db);
  };

  const remove = async (r: RecurringRule) => {
    await deleteRecurringRule(r.id);
    toast(strings.recurring.deleted, {
      duration: 5000,
      action: { label: strings.common.undo, onClick: () => void saveRecurringRule(r) },
    });
  };

  const catMap = new Map((categories ?? []).map((c) => [c.id, c]));

  return (
    <div className="space-y-4">
      <PageHeader
        title={strings.recurring.title}
        backTo="/settings"
        action={
          <Button size="sm" onClick={() => openForm()} disabled={!categories}>
            <Plus aria-hidden /> {strings.common.add}
          </Button>
        }
      />
      {!rules || !categories ? (
        <LoadingState />
      ) : rules.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title={strings.recurring.emptyTitle}
          description={strings.recurring.emptyDesc}
        >
          <Button onClick={() => openForm()}>{strings.recurring.add}</Button>
        </EmptyState>
      ) : (
        <Card className="p-0">
          <ul className="divide-y">
            {rules.map((r) => {
              const c = catMap.get(r.categoryId);
              const title = r.note || c?.name || '?';
              return (
                <li
                  key={r.id}
                  className={cn(
                    'flex items-center gap-1 py-1 pr-1 pl-3',
                    !r.active && 'opacity-70',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => openForm(r)}
                    aria-label={`${strings.common.edit} ${title}`}
                    className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-lg text-left hover:bg-accent/50"
                  >
                    <CategoryIcon icon={c?.icon ?? 'ellipsis'} color={c?.color ?? '#64748B'} />
                    <span className="block min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate font-medium">{title}</span>
                        <span className="shrink-0 font-semibold tabular">
                          {formatTHB(r.amount)}
                        </span>
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {strings.recurring.everyMonth(r.dayOfMonth)} · {strings.recurring.since}{' '}
                        {formatMonthShortTH(r.startMonth)}
                        {!r.active && ` · ${strings.recurring.paused}`}
                      </span>
                    </span>
                  </button>
                  <Switch
                    checked={r.active}
                    aria-label={`${strings.recurring.active} ${title}`}
                    onCheckedChange={(v) => void toggle(r, v)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`${strings.common.delete} ${title}`}
                    className="text-destructive hover:text-destructive"
                    onClick={() => setDeleting(r)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {categories && (
        <RecurringFormDialog
          key={formKey}
          open={formOpen}
          onOpenChange={setFormOpen}
          rule={editing}
          categories={categories}
        />
      )}

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{strings.recurring.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>{strings.recurring.deleteDesc}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{strings.common.cancel}</AlertDialogCancel>
            <AlertDialogAction destructive onClick={() => deleting && void remove(deleting)}>
              {strings.common.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
