import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { ReceiptText, Search, SearchX } from 'lucide-react';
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
import { formatDayTH } from '@/lib/dates';
import { formatTHB } from '@/lib/money';
import { strings } from '@/lib/strings';

export function TransactionsPage() {
  const [month, setMonth] = useMonthParam();
  const [params, setParams] = useSearchParams();
  const { open } = useQuickAdd();
  const categories = useCategories();
  const txs = useMonthTransactions(month);

  const selectedCats = useMemo(() => params.get('cat')?.split(',').filter(Boolean) ?? [], [params]);
  const search = params.get('q') ?? '';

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
  const filtered = useMemo(
    () => (txs ? filterTransactions(txs, { categoryIds: selectedCats, search }) : undefined),
    [txs, selectedCats, search],
  );
  const groups = useMemo(() => (filtered ? groupByDay(filtered) : []), [filtered]);
  const hasFilters = selectedCats.length > 0 || search !== '';

  return (
    <div className="space-y-3">
      <h1 className="sr-only">{strings.transactions.title}</h1>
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
            placeholder={strings.transactions.search}
            aria-label={strings.transactions.search}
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

      {!filtered || !categories ? (
        <LoadingState />
      ) : groups.length === 0 ? (
        hasFilters ? (
          <EmptyState icon={SearchX} title={strings.transactions.emptyFiltered}>
            <Button
              variant="outline"
              onClick={() =>
                setParams(
                  (prev) => {
                    const next = new URLSearchParams(prev);
                    next.delete('cat');
                    next.delete('q');
                    return next;
                  },
                  { replace: true },
                )
              }
            >
              {strings.transactions.clearFilters}
            </Button>
          </EmptyState>
        ) : (
          <EmptyState
            icon={ReceiptText}
            title={strings.transactions.emptyTitle}
            description={strings.transactions.emptyDesc}
          >
            <Button onClick={() => open()}>{strings.dashboard.addFirst}</Button>
          </EmptyState>
        )
      ) : (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {strings.transactions.count(filtered.length)} · {strings.transactions.dayTotal}{' '}
            <span className="tabular">
              {formatTHB(filtered.reduce((s, t) => s + (t.type === 'expense' ? t.amount : 0), 0))}
            </span>
          </p>
          <div className="overflow-clip rounded-xl border bg-card">
            {groups.map((g) => (
              <section key={g.date} aria-label={formatDayTH(g.date)}>
                <h2 className="sticky top-0 z-10 flex items-center justify-between border-b bg-muted/95 px-4 py-2 text-sm backdrop-blur">
                  <span className="font-medium">{formatDayTH(g.date)}</span>
                  <span className="text-muted-foreground tabular">{formatTHB(g.total)}</span>
                </h2>
                <ul className="divide-y">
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
