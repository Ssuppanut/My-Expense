import { lazy, Suspense } from 'react';
import { Card, CardTitle } from '@/components/ui/card';
import type { PacePoint } from '@/lib/aggregate';
import { formatMoney } from '@/lib/money';
import { useTranslation } from 'react-i18next';

const PaceChart = lazy(() => import('./charts').then((m) => ({ default: m.PaceChart })));

function lastDefined(data: PacePoint[], key: 'current' | 'previous') {
  for (let i = data.length - 1; i >= 0; i--) {
    const v = data[i]![key];
    if (v !== undefined) return { day: data[i]!.day, value: v };
  }
  return undefined;
}

export function PaceCard({ data, showPrevious }: { data: PacePoint[]; showPrevious: boolean }) {
  const { t } = useTranslation();
  const cur = lastDefined(data, 'current');
  const prevSameDay = cur ? data[cur.day - 1]?.previous : undefined;
  return (
    <Card aria-labelledby="pace-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle id="pace-title">{t('dashboard.pace')}</CardTitle>
        <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
          <span className="inline-flex items-center gap-1">
            <span className="h-0.5 w-4 bg-primary" /> {t('dashboard.thisMonthLabel')}
          </span>
          {showPrevious && (
            <span className="inline-flex items-center gap-1">
              <span className="w-4 border-t-2 border-dashed border-muted-foreground" />
              {t('dashboard.lastMonthLabel')}
            </span>
          )}
        </div>
      </div>
      <figure>
        <Suspense fallback={<div className="h-48 w-full rounded-lg bg-muted/50" />}>
          <PaceChart
            data={showPrevious ? data : data.map((d) => ({ ...d, previous: undefined }))}
          />
        </Suspense>
        <figcaption className="sr-only">
          <span>{t('dashboard.paceChart')}. </span>
          {cur && (
            <span>
              {t('dashboard.paceSummaryCurrent', { day: cur.day, amount: formatMoney(cur.value) })}
              .{' '}
            </span>
          )}
          {showPrevious && prevSameDay !== undefined && (
            <span>{t('dashboard.paceSummaryPrevious', { amount: formatMoney(prevSameDay) })}</span>
          )}
        </figcaption>
      </figure>
    </Card>
  );
}
