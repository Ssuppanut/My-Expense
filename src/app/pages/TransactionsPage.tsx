import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { CalendarClock, ReceiptText, Repeat, Search, SearchX, Trash2 } from 'lucide-react';
import { MonthSwitcher } from '@/components/MonthSwitcher';
import { CategoryFilter } from '@/components/transactions/CategoryFilter';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { useQuickAdd } from '@/components/quick-add/context';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { CategoryIcon } from '@/components/CategoryIcon';
import { deleteMonth, listRecurringRules, restoreTransactions } from '@/db/repo';
import type { NamedCategory } from '@/lib/categories';
import { upcomingInMonth, type UpcomingOccurrence } from '@/lib/subscriptions';
import { useCategories, useMonthTransactions } from '@/hooks/useData';
import { useMonthParam } from '@/hooks/useMonthParam';
import { filterTransactions, groupByDay } from '@/lib/aggregate';
import {
  daysBetween,
  formatDay,
  formatDayShort,
  formatMonth,
  formatRelativeDays,
  todayISO,
} from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

function UpcomingSection({
  items,
  categories,
  today,
}: {
  items: UpcomingOccurrence[];
  categories: Map<string, NamedCategory>;
  today: string;
}) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="upcoming-title" className="space-y-1" data-testid="upcoming">
      <div className="px-1 py-2">
        <h2 id="upcoming-title" className="text-sm font-medium text-muted-foreground">
          {t('transactions.upcomingTitle')}
        </h2>
        <p className="text-xs text-muted-foreground">{t('transactions.upcomingNote')}</p>
      </div>
      <ul className="space-y-1 rounded-xl bg-card/60 py-1">
        {items.map(({ rule, date }) => {
          const category = categories.get(rule.categoryId);
          const title = rule.title || category?.name || '?';
          const when = t('subscriptions.dueOn', {
            date: formatDayShort(date),
            relative: formatRelativeDays(daysBetween(today, date)),
          });
          return (
            <li key={`${rule.id}-${date}`}>
              <Link
                to="/subscriptions"
                className="flex min-h-14 items-center gap-3 px-4 py-2 text-muted-foreground hover:bg-accent/50"
              >
                <CategoryIcon
                  icon={category?.icon ?? 'ellipsis'}
                  color={category?.color ?? '#64748B'}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{title}</span>
                  <span className="block truncate text-xs">{when}</span>
                </span>
                <span className="shrink-0 tabular">{formatMoney(rule.amount)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function TransactionsPage() {
  const { t } = useTranslation();
  const [month, setMonth] = useMonthParam();
  const [params, setParams] = useSearchParams();
  const { open } = useQuickAdd();
  const categories = useCategories();
  const txs = useMonthTransactions(month);
  const rules = useLiveQuery(() => listRecurringRules(), []);
  const today = todayISO();
  const [clearOpen, setClearOpen] = useState(false);

  const selectedCats = useMemo(() => params.get('cat')?.split(',').filter(Boolean) ?? [], [params]);
  const search = params.get('q') ?? '';
  const recurringOnly = params.get('rec') === '1';

  const setParam = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );

  const catMap = useMemo(() => new Map((categories ?? []).map((c) => [c.id, c])), [categories]);
  const categoryNames = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c.name])),
    [categories],
  );
  const filtered = useMemo(
    () =>
      txs
        ? filterTransactions(txs, {
            categoryIds: selectedCats,
            search,
            categoryNames,
            recurringOnly,
          })
        : undefined,
    [txs, selectedCats, search, categoryNames, recurringOnly],
  );
  const groups = useMemo(() => (filtered ? groupByDay(filtered) : []), [filtered]);
  const hasFilters = selectedCats.length > 0 || search !== '' || recurringOnly;
  const upcoming = useMemo(() => {
    if (!recurringOnly || !rules || !categories) return [];
    const items = upcomingInMonth(rules, month, today);
    // Respect the category filter and the search, like the recorded rows.
    return filterTransactions(
      items.map((u) => ({ ...u, categoryId: u.rule.categoryId, title: u.rule.title })),
      { categoryIds: selectedCats, search, categoryNames },
    );
  }, [recurringOnly, rules, categories, month, today, selectedCats, search, categoryNames]);
  const monthTotal = (txs ?? []).reduce((s, tx) => s + (tx.type === 'expense' ? tx.amount : 0), 0);

  const clearMonth = async () => {
    const removed = await deleteMonth(month);
    setClearOpen(false);
    toast(t('transactions.monthCleared', { count: removed.length }), {
      duration: 10_000,
      action: { label: t('common.undo'), onClick: () => void restoreTransactions(removed) },
    });
  };

  return (
    <div className="space-y-3">
      <h1 className="sr-only">{t('transactions.title')}</h1>
      <MonthSwitcher month={month} onChange={setMonth} />

      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setParam('q', e.target.value)}
            placeholder={t('transactions.search')}
            aria-label={t('transactions.searchLabel')}
            className="pl-9"
          />
        </div>
        {categories && (
          <CategoryFilter
            categories={categories}
            selected={selectedCats}
            onChange={(ids) => setParam('cat', ids.join(','))}
          />
        )}
      </div>

      <div>
        <button
          type="button"
          aria-pressed={recurringOnly}
          onClick={() => setParam('rec', recurringOnly ? '' : '1')}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm',
            recurringOnly
              ? 'bg-primary font-medium text-primary-foreground'
              : 'bg-card hover:bg-accent',
          )}
        >
          <Repeat className="size-4" aria-hidden />
          {t('transactions.recurringOnly')}
        </button>
      </div>

      {!filtered || !categories || !txs ? (
        <LoadingState />
      ) : groups.length === 0 && upcoming.length === 0 ? (
        recurringOnly && selectedCats.length === 0 && search === '' ? (
          <EmptyState
            icon={CalendarClock}
            title={t('transactions.billsEmptyTitle')}
            description={t('transactions.billsEmptyDesc')}
          >
            <Button asChild variant="outline">
              <Link to="/subscriptions">{t('transactions.openBills')}</Link>
            </Button>
          </EmptyState>
        ) : hasFilters ? (
          <EmptyState icon={SearchX} title={t('transactions.emptyFiltered')}>
            <Button
              variant="outline"
              onClick={() =>
                setParams(
                  (prev) => {
                    const next = new URLSearchParams(prev);
                    next.delete('cat');
                    next.delete('q');
                    next.delete('rec');
                    return next;
                  },
                  { replace: true },
                )
              }
            >
              {t('transactions.clearFilters')}
            </Button>
          </EmptyState>
        ) : (
          <EmptyState
            icon={ReceiptText}
            title={t('transactions.emptyTitle')}
            description={t('transactions.emptyDesc')}
          >
            <Button onClick={() => open()}>{t('dashboard.addFirst')}</Button>
          </EmptyState>
        )
      ) : (
        <>
          {groups.length > 0 && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {t('transactions.summary', {
                count: t('transactions.count', { count: filtered.length }),
                total: formatMoney(
                  filtered.reduce((s, tx) => s + (tx.type === 'expense' ? tx.amount : 0), 0),
                ),
              })}
            </p>
          )}
          <div className="space-y-2">
            {groups.map((g) => (
              <section key={g.date} aria-label={formatDay(g.date)}>
                <h2 className="sticky top-0 z-10 flex items-center justify-between bg-background/95 px-1 py-2 text-sm backdrop-blur">
                  <span className="font-medium">{formatDay(g.date)}</span>
                  <span className="text-muted-foreground tabular">{formatMoney(g.total)}</span>
                </h2>
                <ul className="space-y-1 overflow-clip rounded-xl bg-card py-1">
                  {g.items.map((t) => (
                    <TransactionRow
                      key={t.id}
                      tx={t}
                      category={catMap.get(t.categoryId)}
                      onEdit={open}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {upcoming.length > 0 && (
            <UpcomingSection items={upcoming} categories={catMap} today={today} />
          )}
        </>
      )}

      {txs && (
        <div className="flex justify-center pt-2">
          <Button
            variant="ghost"
            className="text-destructive hover:text-destructive"
            disabled={txs.length === 0}
            onClick={() => setClearOpen(true)}
          >
            <Trash2 aria-hidden />
            {t('transactions.clearMonth')}
          </Button>
        </div>
      )}

      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('transactions.clearMonthTitle', { month: formatMonth(month) })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('transactions.clearMonthDesc', {
                count: txs?.length ?? 0,
                total: formatMoney(monthTotal),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction destructive onClick={() => void clearMonth()}>
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
