import { TrendingDown, TrendingUp } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/card';
import type { Delta } from '@/lib/aggregate';
import { formatMoney } from '@/lib/money';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export function TotalCard({ total, delta }: { total: number; delta: Delta | null }) {
  const { t } = useTranslation();
  const up = delta && delta.amount > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  const totalText = formatMoney(total, { hideZeroDecimals: true });
  return (
    <Card aria-labelledby="total-title">
      <CardTitle id="total-title">{t('dashboard.totalSpent')}</CardTitle>
      <p
        className={cn(
          'mt-1 font-bold tracking-tight break-all tabular',
          // Long totals (9 digits, wide symbols) shrink so they never overflow at 375 px.
          totalText.length > 14 ? 'text-2xl' : totalText.length > 11 ? 'text-3xl' : 'text-4xl',
        )}
        data-testid="month-total"
      >
        {totalText}
      </p>
      {delta && delta.amount !== 0 && (
        <p
          className={cn(
            'mt-2 flex flex-wrap items-center gap-x-1.5 text-sm font-medium',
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
      )}
    </Card>
  );
}
