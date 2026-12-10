import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { listCategories, listTransactionsInMonth } from '@/db/repo';
import { useTranslation } from 'react-i18next';
import { withDisplayNames, type NamedCategory } from '@/lib/categories';

export const SAVE_ON_TAP_KEY = 'saveOnCategoryTap';

/** All categories ordered, including archived. undefined while loading. */
export function useCategories(): NamedCategory[] | undefined {
  const { t } = useTranslation();
  const cats = useLiveQuery(() => listCategories(true), []);
  return cats && withDisplayNames(cats, t);
}

export function useCategoryMap(): Map<string, NamedCategory> | undefined {
  const cats = useCategories();
  return cats && new Map(cats.map((c) => [c.id, c]));
}

export function useMonthTransactions(month: string) {
  return useLiveQuery(() => listTransactionsInMonth(month), [month]);
}

export function useSaveOnCategoryTap(): boolean {
  const v = useLiveQuery(() => db.meta.get(SAVE_ON_TAP_KEY), []);
  return v === undefined ? true : v.value !== false;
}

/** Transaction count per category across all time, used for "most used first". */
export function useCategoryUsage(): Map<string, number> | undefined {
  return useLiveQuery(async () => {
    const counts = new Map<string, number>();
    await db.transactions.orderBy('categoryId').eachKey((key) => {
      const k = String(key);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    });
    return counts;
  }, []);
}

export function useIsDatabaseEmpty(): boolean | undefined {
  return useLiveQuery(async () => (await db.transactions.count()) === 0, []);
}

/** Most recent transactions (up to 1000), for title suggestions. */
export function useRecentTransactions() {
  return useLiveQuery(() => db.transactions.orderBy('date').reverse().limit(1000).toArray(), []);
}

/** A value from the meta table. undefined while loading and when it is not set. */
export function useMeta<T>(key: string): T | undefined {
  return useLiveQuery(async () => (await db.meta.get(key))?.value as T | undefined, [key]);
}
