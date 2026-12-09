import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Database, Wallet } from 'lucide-react';
import { MonthSwitcher } from '@/components/MonthSwitcher';
import { TotalCard } from '@/components/dashboard/TotalCard';
import { CategoryBreakdown } from '@/components/dashboard/CategoryBreakdown';
import { PaceCard } from '@/components/dashboard/PaceCard';
import { HighlightsCard } from '@/components/dashboard/HighlightsCard';
import { RecentCard } from '@/components/dashboard/RecentCard';
import { useQuickAdd } from '@/components/quick-add/context';
import { Button } from '@/components/ui/button';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { useCategoryMap, useIsDatabaseEmpty, useMonthTransactions } from '@/hooks/useData';
import { useMonthParam } from '@/hooks/useMonthParam';
import { loadSampleData } from '@/db/repo';
import {
  byCategory,
  highlights,
  monthDelta,
  paceSeries,
  recent,
  totalForMonth,
} from '@/lib/aggregate';
import { addMonths, currentMonth, todayISO } from '@/lib/dates';
import { useTranslation } from 'react-i18next';

export function DashboardPage() {
  const { t } = useTranslation();
  const [month, setMonth] = useMonthParam();
  const prevMonth = addMonths(month, -1);
  const txs = useMonthTransactions(month);
  const prevTxs = useMonthTransactions(prevMonth);
  const categories = useCategoryMap();
  const dbEmpty = useIsDatabaseEmpty();
  const { open } = useQuickAdd();
  const [loadingSample, setLoadingSample] = useState(false);

  const view = useMemo(() => {
    if (!txs || !prevTxs || !categories) return undefined;
    const now = currentMonth();
    const todayDay = month === now ? Number(todayISO().slice(8, 10)) : undefined;
    const total = totalForMonth(txs, month);
    const prevTotal = totalForMonth(prevTxs, prevMonth);
    return {
      total,
      delta: monthDelta(total, prevTotal, prevTxs.length > 0),
      cats: byCategory(txs, categories),
      pace: paceSeries(txs, month, prevTxs, prevMonth, todayDay),
      hl: highlights(txs, categories, month, todayDay),
      recent: recent(txs, 5),
      hasPrev: prevTotal > 0,
    };
  }, [txs, prevTxs, categories, month, prevMonth]);

  const onLoadSample = async () => {
    setLoadingSample(true);
    try {
      await loadSampleData();
      toast.success(t('dashboard.sampleLoaded'));
    } finally {
      setLoadingSample(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="sr-only">{t('dashboard.title')}</h1>
      <MonthSwitcher month={month} onChange={setMonth} />
      {!view || !categories ? (
        <LoadingState />
      ) : view.hl.count === 0 ? (
        <EmptyState
          icon={Wallet}
          title={t('dashboard.emptyTitle')}
          description={t('dashboard.emptyDesc')}
        >
          <Button onClick={() => open()}>{t('dashboard.addFirst')}</Button>
          {dbEmpty && (
            <Button variant="outline" onClick={() => void onLoadSample()} disabled={loadingSample}>
              <Database aria-hidden />
              {loadingSample ? t('common.loading') : t('dashboard.loadSample')}
            </Button>
          )}
        </EmptyState>
      ) : (
        <>
          <TotalCard total={view.total} delta={view.delta} />
          <CategoryBreakdown data={view.cats} total={view.total} month={month} />
          <PaceCard data={view.pace} showPrevious={view.hasPrev} />
          <HighlightsCard data={view.hl} categories={categories} />
          <RecentCard items={view.recent} categories={categories} month={month} />
        </>
      )}
    </div>
  );
}
