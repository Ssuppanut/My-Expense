import { Card, CardTitle } from '@/components/ui/card';
import type { Category } from '@/db/types';
import type { Highlights } from '@/lib/aggregate';
import { formatDayShort } from '@/lib/dates';
import { formatTHB } from '@/lib/money';
import { useTranslation } from 'react-i18next';

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg bg-muted/60 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 truncate font-semibold tabular">{value}</dd>
      {sub && <dd className="truncate text-xs text-muted-foreground">{sub}</dd>}
    </div>
  );
}

export function HighlightsCard({
  data,
  categories,
}: {
  data: Highlights;
  categories: Map<string, Category>;
}) {
  const { t } = useTranslation();
  const big = data.biggest;
  const bigCat = big ? categories.get(big.categoryId) : undefined;
  return (
    <Card aria-labelledby="hl-title" className="space-y-3">
      <CardTitle id="hl-title">{t('dashboard.highlights')}</CardTitle>
      <dl className="grid grid-cols-2 gap-2">
        <Stat
          label={t('dashboard.topCategory')}
          value={data.topCategory?.category?.name ?? '-'}
          sub={
            data.topCategory
              ? formatTHB(data.topCategory.amount, { hideZeroDecimals: true })
              : undefined
          }
        />
        <Stat
          label={t('dashboard.biggestExpense')}
          value={big ? formatTHB(big.amount, { hideZeroDecimals: true }) : '-'}
          sub={
            big
              ? [bigCat?.name, big.note, formatDayShort(big.date)].filter(Boolean).join(' · ')
              : undefined
          }
        />
        <Stat
          label={t('dashboard.avgPerDay')}
          value={formatTHB(data.averagePerDay, { hideZeroDecimals: true })}
        />
        <Stat
          label={t('dashboard.txCount')}
          value={`${data.count} ${t('dashboard.txCountUnit')}`}
        />
      </dl>
    </Card>
  );
}
