import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { ReceiptText, Repeat, Search, SearchX } from 'lucide-react';
import { MonthSwitcher } from '@/components/MonthSwitcher';
import { CategoryFilter } from '@/components/transactions/CategoryFilter';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { useQuickAdd } from '@/components/quick-add/context';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCategories, useMonthTransactions } from '@/hooks/useData';
import { useMonthParam } from '@/hooks/useMonthParam';
import { filterTransactions, groupByDay } from '@/lib/aggregate';
import { formatDay } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export function TransactionsPage() {
  const { t } = useTranslation();
  const [month, setMonth] = useMonthParam();
  const [params, setParams] = useSearchParams();
  const { open } = useQuickAdd();
  const categories = useCategories();
  const txs = useMonthTransactions(month);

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

      {!filtered || !categories ? (
        <LoadingState />
      ) : groups.length === 0 ? (
        hasFilters ? (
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
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {t('transactions.summary', {
              count: t('transactions.count', { count: filtered.length }),
              total: formatMoney(
                filtered.reduce((s, tx) => s + (tx.type === 'expense' ? tx.amount : 0), 0),
              ),
            })}
          </p>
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
        </>
      )}
    </div>
  );
}
