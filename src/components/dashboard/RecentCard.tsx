import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/card';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { useQuickAdd } from '@/components/quick-add/context';
import type { Category, Transaction } from '@/db/types';
import { formatDayShortTH } from '@/lib/dates';
import { strings } from '@/lib/strings';

export function RecentCard({
  items,
  categories,
  month,
}: {
  items: Transaction[];
  categories: Map<string, Category>;
  month: string;
}) {
  const { open } = useQuickAdd();
  return (
    <Card aria-labelledby="recent-title" className="p-0">
      <div className="flex items-center justify-between px-4 pt-3">
        <CardTitle id="recent-title">{strings.dashboard.recent}</CardTitle>
        <Link
          to={`/transactions?month=${month}`}
          className="-mr-2 inline-flex min-h-11 items-center gap-0.5 rounded-lg px-2 text-sm font-medium hover:bg-accent"
        >
          {strings.common.seeAll}
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
      <ul className="divide-y overflow-hidden rounded-b-xl">
        {items.map((t) => (
          <TransactionRow
            key={t.id}
            tx={t}
            category={categories.get(t.categoryId)}
            onEdit={open}
            subtitle={formatDayShortTH(t.date)}
            swipeable={false}
          />
        ))}
      </ul>
    </Card>
  );
}
