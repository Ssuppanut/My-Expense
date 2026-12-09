import { TrendingDown, TrendingUp } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/card';
import type { Delta } from '@/lib/aggregate';
import { formatTHB } from '@/lib/money';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export function TotalCard({ total, delta }: { total: number; delta: Delta | null }) {
  const { t } = useTranslation();
  const up = delta && delta.amount > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <Card aria-labelledby="total-title">
      <CardTitle id="total-title">{t('dashboard.totalSpent')}</CardTitle>
      <p className="mt-1 text-4xl font-bold tracking-tight tabular" data-testid="month-total">
        {formatTHB(total, { hideZeroDecimals: true })}
      </p>
      {delta && delta.amount !== 0 && (
        <p
          className={cn(
            'mt-2 inline-flex items-center gap-1.5 text-sm font-medium',
            up ? 'text-destructive' : 'text-success',
          )}
        >
          <Icon className="size-4" aria-hidden />
          <span className="sr-only">{up ? t('dashboard.up') : t('dashboard.down')}</span>
          <span className="tabular">
            {formatTHB(Math.abs(delta.amount), { hideZeroDecimals: true })}
            {delta.percent !== null && ` (${Math.abs(delta.percent).toFixed(1)}%)`}
          </span>
          <span className="font-normal text-muted-foreground">{t('dashboard.vsLastMonth')}</span>
        </p>
      )}
    </Card>
  );
}
