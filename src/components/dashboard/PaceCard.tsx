import { lazy, Suspense } from 'react';
import { Card, CardTitle } from '@/components/ui/card';
import type { PacePoint } from '@/lib/aggregate';
import { formatTHB } from '@/lib/money';
import { strings } from '@/lib/strings';

const PaceChart = lazy(() => import('./charts').then((m) => ({ default: m.PaceChart })));

function lastDefined(data: PacePoint[], key: 'current' | 'previous') {
  for (let i = data.length - 1; i >= 0; i--) {
    const v = data[i]![key];
    if (v !== undefined) return { day: data[i]!.day, value: v };
  }
  return undefined;
}

export function PaceCard({ data, showPrevious }: { data: PacePoint[]; showPrevious: boolean }) {
  const cur = lastDefined(data, 'current');
  const prevSameDay = cur ? data[cur.day - 1]?.previous : undefined;
  return (
    <Card aria-labelledby="pace-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle id="pace-title">{strings.dashboard.pace}</CardTitle>
        <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
          <span className="inline-flex items-center gap-1">
            <span className="h-0.5 w-4 bg-primary" /> {strings.dashboard.thisMonthLabel}
          </span>
          {showPrevious && (
            <span className="inline-flex items-center gap-1">
              <span className="w-4 border-t-2 border-dashed border-muted-foreground" />
              {strings.dashboard.lastMonthLabel}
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
          {strings.dashboard.paceChart}
          {cur &&
            `. ${strings.dashboard.thisMonthLabel} ${strings.dashboard.day} ${cur.day}: ${formatTHB(cur.value)}`}
          {showPrevious &&
            prevSameDay !== undefined &&
            `. ${strings.dashboard.lastMonthLabel}: ${formatTHB(prevSameDay)}`}
        </figcaption>
      </figure>
    </Card>
  );
}
