import { lazy, Suspense, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import {
  CalendarClock,
  ChevronDown,
  CircleStop,
  History,
  MoreVertical,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CategoryIcon } from '@/components/CategoryIcon';
import { FloatingAddButton } from '@/components/FloatingAddButton';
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
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { ResponsiveMenu, type MenuAction } from '@/components/ui/responsive-menu';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { Switch } from '@/components/ui/switch';
import {
  countMissingCharges,
  deleteRecurringRule,
  endRecurringRuleToday,
  fillMissingCharges,
  listRecurringRules,
  pauseRecurringRule,
  restoreRecurringRule,
  resumeRecurringRule,
} from '@/db/repo';
import type { RecurringRule } from '@/db/types';
import { useCategoryMap } from '@/hooks/useData';
import type { NamedCategory } from '@/lib/categories';
import { daysBetween, formatDayShort, formatRelativeDays, todayISO } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { dueGroup, isEnded, nextDueDate, summarize, type DueGroup } from '@/lib/subscriptions';
import { cn } from '@/lib/utils';

// The form (react-hook-form, zod) loads only when it is first opened.
const SubscriptionFormSheet = lazy(() =>
  import('@/components/subscriptions/SubscriptionFormSheet').then((m) => ({
    default: m.SubscriptionFormSheet,
  })),
);

const GROUPS: { key: DueGroup; label: string }[] = [
  { key: 'today', label: 'subscriptions.groupToday' },
  { key: 'week', label: 'subscriptions.groupWeek' },
  { key: 'month', label: 'subscriptions.groupMonth' },
  { key: 'later', label: 'subscriptions.groupLater' },
];

type Variant = 'due' | 'paused' | 'ended';

function SummaryCard({ rules, today }: { rules: RecurringRule[]; today: string }) {
  const { t } = useTranslation();
  const s = summarize(rules, today);
  const money = (v: number) => formatMoney(v, { hideZeroDecimals: true });
  return (
    <Card aria-labelledby="sub-summary-title">
      <CardTitle id="sub-summary-title">{t('subscriptions.perMonth')}</CardTitle>
      <p
        className="mt-1 text-3xl font-bold tracking-tight break-all tabular"
        data-testid="fixed-per-month"
      >
        {money(s.perMonth)}
      </p>
      <p className="text-xs text-muted-foreground">{t('subscriptions.perMonthHint')}</p>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
        <div className="min-w-0">
          <dt className="text-muted-foreground">{t('subscriptions.perYear')}</dt>
          <dd className="font-semibold break-words tabular">{money(s.perYear)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted-foreground">{t('subscriptions.dueThisMonth')}</dt>
          <dd className="font-semibold break-words tabular">{money(s.dueThisMonth)}</dd>
          {s.remainingThisMonth > 0 && (
            <dd className="text-xs text-muted-foreground">
              {t('subscriptions.remaining', { amount: money(s.remainingThisMonth) })}
            </dd>
          )}
        </div>
        <div className="min-w-0">
          <dt className="text-muted-foreground">{t('subscriptions.next30')}</dt>
          <dd className="font-semibold break-words tabular">{money(s.next30Days)}</dd>
        </div>
      </dl>
    </Card>
  );
}

function SubscriptionRow({
  rule,
  category,
  today,
  variant,
  onEdit,
  onDelete,
  onFill,
}: {
  rule: RecurringRule;
  category?: NamedCategory;
  today: string;
  variant: Variant;
  onEdit: (r: RecurringRule) => void;
  onDelete: (r: RecurringRule) => void;
  onFill: (r: RecurringRule) => void;
}) {
  const { t } = useTranslation();
  const name = rule.title || category?.name || '?';
  const due = variant === 'due' ? nextDueDate(rule, today) : null;

  let when = '';
  if (due) {
    when = t('subscriptions.dueOn', {
      date: formatDayShort(due),
      relative: formatRelativeDays(daysBetween(today, due)),
    });
  } else if (variant === 'ended' && rule.endDate) {
    when = t('subscriptions.endedOn', { date: formatDayShort(rule.endDate) });
  } else if (rule.endDate) {
    when = t('subscriptions.endsOn', { date: formatDayShort(rule.endDate) });
  }

  const pause = async () => {
    await pauseRecurringRule(rule.id);
    toast(t('subscriptions.pausedToast'));
  };
  const resume = async () => {
    await resumeRecurringRule(rule.id);
    toast(t('subscriptions.resumedToast'));
  };

  const actions: MenuAction[] = [
    { key: 'edit', label: t('subscriptions.edit'), icon: Pencil, onSelect: () => onEdit(rule) },
    ...(variant === 'due'
      ? [
          {
            key: 'pause',
            label: t('subscriptions.pause'),
            icon: Pause,
            onSelect: () => void pause(),
          },
        ]
      : []),
    ...(variant === 'paused'
      ? [
          {
            key: 'resume',
            label: t('subscriptions.resume'),
            icon: Play,
            onSelect: () => void resume(),
          },
        ]
      : []),
    {
      key: 'fill',
      label: t('subscriptions.fillPast'),
      icon: History,
      onSelect: () => onFill(rule),
    },
    ...(variant !== 'ended'
      ? [
          {
            key: 'end',
            label: t('subscriptions.endToday'),
            icon: CircleStop,
            onSelect: () =>
              void endRecurringRuleToday(rule.id).then(() => toast(t('subscriptions.endedToast'))),
          },
        ]
      : []),
    {
      key: 'delete',
      label: t('subscriptions.delete'),
      icon: Trash2,
      destructive: true,
      onSelect: () => onDelete(rule),
    },
  ];

  return (
    <li className={cn('flex items-center', variant !== 'due' && 'opacity-70')}>
      <button
        type="button"
        onClick={() => onEdit(rule)}
        aria-label={t('common.editItem', { name })}
        className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 pr-1 pl-4 text-left hover:bg-accent/50"
      >
        <CategoryIcon icon={category?.icon ?? 'ellipsis'} color={category?.color ?? '#64748B'} />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-baseline gap-2">
            <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
            <span className="shrink-0 font-semibold tabular">{formatMoney(rule.amount)}</span>
          </span>
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
            <span className="shrink-0 rounded-full bg-secondary px-2 py-px text-xs text-secondary-foreground">
              {t(`subscriptions.${rule.cycle}`)}
            </span>
            {when && <span className="truncate">{when}</span>}
          </span>
        </span>
      </button>
      {variant !== 'ended' && (
        <Switch
          checked={rule.status === 'active'}
          onCheckedChange={(on) => void (on ? resume() : pause())}
          aria-label={t('subscriptions.activeToggle', { name })}
          className="ml-1 shrink-0"
        />
      )}
      <ResponsiveMenu
        title={name}
        trigger={
          <button
            type="button"
            aria-label={t('common.optionsFor', { name })}
            className="mr-1 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent"
          >
            <MoreVertical className="size-5" />
          </button>
        }
        actions={actions}
      />
    </li>
  );
}

/** Muted, collapsed by default. */
function CollapsedSection({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <details className="group rounded-xl bg-card">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium text-muted-foreground [&::-webkit-details-marker]:hidden">
        <span className="flex-1">
          {title} ({count})
        </span>
        <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <ul className="space-y-1 pb-1">{children}</ul>
    </details>
  );
}

export function SubscriptionsPage() {
  const { t } = useTranslation();
  const rules = useLiveQuery(() => listRecurringRules(), []);
  const categories = useCategoryMap();
  const today = todayISO();
  const [form, setForm] = useState<{ open: boolean; rule?: RecurringRule; key: number }>({
    open: false,
    key: 0,
  });
  const [toDelete, setToDelete] = useState<RecurringRule | null>(null);
  const [toFill, setToFill] = useState<{ rule: RecurringRule; count: number } | null>(null);

  const askFill = async (rule: RecurringRule) => {
    const count = await countMissingCharges(rule.id);
    if (count === 0) toast(t('subscriptions.fillNone'));
    else setToFill({ rule, count });
  };
  const confirmFill = async () => {
    if (!toFill) return;
    const created = await fillMissingCharges(toFill.rule.id);
    setToFill(null);
    toast.success(t('subscriptions.generated', { count: created.length }));
  };

  const openForm = (rule?: RecurringRule) => setForm((f) => ({ open: true, rule, key: f.key + 1 }));

  const sections = useMemo(() => {
    const due: { rule: RecurringRule; date: string }[] = [];
    const paused: RecurringRule[] = [];
    const ended: RecurringRule[] = [];
    for (const r of rules ?? []) {
      if (isEnded(r, today)) ended.push(r);
      else if (r.status === 'paused') paused.push(r);
      else {
        const date = nextDueDate(r, today);
        if (date) due.push({ rule: r, date });
      }
    }
    due.sort((a, b) => a.date.localeCompare(b.date) || a.rule.title.localeCompare(b.rule.title));
    ended.sort((a, b) => (b.endDate ?? '').localeCompare(a.endDate ?? ''));
    return { due, paused, ended };
  }, [rules, today]);

  const confirmDelete = async () => {
    if (!toDelete) return;
    const removed = await deleteRecurringRule(toDelete.id);
    setToDelete(null);
    toast(t('subscriptions.deleted'), {
      duration: 5000,
      action: removed
        ? { label: t('common.undo'), onClick: () => void restoreRecurringRule(removed) }
        : undefined,
    });
  };

  const addButton = (
    <Button onClick={() => openForm()}>
      <Plus className="size-4" aria-hidden />
      {t('subscriptions.add')}
    </Button>
  );

  const row = (r: RecurringRule, variant: Variant) => (
    <SubscriptionRow
      key={r.id}
      rule={r}
      category={categories?.get(r.categoryId)}
      today={today}
      variant={variant}
      onEdit={openForm}
      onDelete={setToDelete}
      onFill={(r) => void askFill(r)}
    />
  );

  return (
    <div className="space-y-4">
      <h1 className="sr-only">{t('subscriptions.title')}</h1>

      {!rules || !categories ? (
        <LoadingState />
      ) : rules.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={t('subscriptions.emptyTitle')}
          description={t('subscriptions.emptyDesc')}
        >
          {addButton}
        </EmptyState>
      ) : (
        <>
          <SummaryCard rules={rules} today={today} />

          {sections.due.length > 0 && (
            <section aria-labelledby="due-title" className="space-y-2">
              <div>
                <h2 id="due-title" className="text-base font-semibold">
                  {t('subscriptions.dueTitle')}
                </h2>
                <p className="text-sm text-muted-foreground">{t('subscriptions.autoNote')}</p>
              </div>
              <div
                className="space-y-1 overflow-clip rounded-xl bg-card py-1"
                data-testid="due-list"
              >
                {GROUPS.map(({ key, label }) => {
                  const items = sections.due.filter((d) => dueGroup(d.date, today) === key);
                  if (items.length === 0) return null;
                  return (
                    <section key={key} aria-label={t(label)}>
                      <h3 className="px-4 pt-2 pb-0.5 text-sm font-medium text-muted-foreground">
                        {t(label)}
                      </h3>
                      <ul className="space-y-1">{items.map((d) => row(d.rule, 'due'))}</ul>
                    </section>
                  );
                })}
              </div>
            </section>
          )}

          {sections.paused.length > 0 && (
            <CollapsedSection title={t('subscriptions.paused')} count={sections.paused.length}>
              {sections.paused.map((r) => row(r, 'paused'))}
            </CollapsedSection>
          )}
          {sections.ended.length > 0 && (
            <CollapsedSection title={t('subscriptions.ended')} count={sections.ended.length}>
              {sections.ended.map((r) => row(r, 'ended'))}
            </CollapsedSection>
          )}
        </>
      )}

      {!!rules?.length && (
        <FloatingAddButton label={t('subscriptions.add')} onClick={() => openForm()} />
      )}

      {form.key > 0 && (
        <Suspense fallback={null}>
          <SubscriptionFormSheet
            key={form.key}
            open={form.open}
            onOpenChange={(open) => setForm((f) => ({ ...f, open }))}
            rule={form.rule}
          />
        </Suspense>
      )}

      <AlertDialog open={!!toFill} onOpenChange={(o) => !o && setToFill(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('subscriptions.fillTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('subscriptions.fillDesc', { count: toFill?.count ?? 0 })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmFill()}>
              {t('subscriptions.fillConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('subscriptions.deleteTitle', {
                name:
                  toDelete?.title || (toDelete && categories?.get(toDelete.categoryId)?.name) || '',
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>{t('subscriptions.deleteDesc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction destructive onClick={() => void confirmDelete()}>
              {t('subscriptions.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
