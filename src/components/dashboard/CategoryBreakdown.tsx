import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { CategoryIcon } from '@/components/CategoryIcon';
import { Card, CardTitle } from '@/components/ui/card';
import type { CategoryTotal, Delta } from '@/lib/aggregate';
import { formatMoney } from '@/lib/money';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

const DonutChart = lazy(() => import('./charts').then((m) => ({ default: m.DonutChart })));

/** Change against the previous month, shown under the donut. */
function DeltaLine({ delta }: { delta: Delta }) {
  const { t } = useTranslation();
  const up = delta.amount > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <p
      className={cn(
        'mt-3 flex flex-wrap items-center justify-center gap-x-1.5 text-sm font-medium',
        up ? 'text-destructive' : 'text-success',
      )}
    >
      <Icon className="size-4" aria-hidden />
      <span className="sr-only">{up ? t('dashboard.up') : t('dashboard.down')}</span>
      <span className="tabular">
        {formatMoney(Math.abs(delta.amount), { hideZeroDecimals: true })}
        {delta.percent !== null && ` (${Math.abs(delta.percent).toFixed(1)}%)`}
      </span>
      <span className="font-normal text-muted-foreground">{t('dashboard.vsLastMonth')}</span>
    </p>
  );
}

export function CategoryBreakdown({
  data,
  total,
  delta,
  month,
}: {
  data: CategoryTotal[];
  total: number;
  delta: Delta | null;
  month: string;
}) {
  const { t } = useTranslation();
  return (
    <Card aria-labelledby="by-cat-title" className="space-y-4">
      <CardTitle id="by-cat-title">{t('dashboard.byCategory')}</CardTitle>
      <figure>
        <Suspense
          fallback={
            <div className="mx-auto aspect-square w-full max-w-80 rounded-full [box-shadow:inset_0_0_0_20px_var(--muted)]" />
          }
        >
          <DonutChart data={data} total={total} />
        </Suspense>
        {/* The chart is hidden from assistive technology, so the total is also here as text. */}
        <figcaption className="sr-only">
          {t('dashboard.byCategoryChart')} {t('dashboard.totalSpent')}:{' '}
          {formatMoney(total, { hideZeroDecimals: true })}
        </figcaption>
        {delta && delta.amount !== 0 && <DeltaLine delta={delta} />}
      </figure>
      <ol className="-mx-2 space-y-0.5">
        {data.map((d) => (
          <li key={d.categoryId}>
            <Link
              to={`/transactions?month=${month}&cat=${d.categoryId}`}
              className="flex min-h-14 items-center gap-3 rounded-lg px-2 py-2 hover:bg-accent"
            >
              <CategoryIcon
                icon={d.category?.icon ?? 'ellipsis'}
                color={d.category?.color ?? '#64748B'}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{d.category?.name ?? '?'}</span>
                  <span className="shrink-0 font-semibold tabular">
                    {formatMoney(d.amount, { hideZeroDecimals: true })}
                  </span>
                </span>
                <span className="mt-1 flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${Math.max(d.percent, 1)}%`,
                        backgroundColor: d.category?.color,
                      }}
                    />
                  </span>
                  <span className="w-12 shrink-0 text-right text-xs text-muted-foreground tabular">
                    {d.percent.toFixed(1)}%
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
