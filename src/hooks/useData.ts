import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { listCategories, listTransactionsInMonth } from '@/db/repo';
import type { Category } from '@/db/types';

export const SAVE_ON_TAP_KEY = 'saveOnCategoryTap';

/** All categories ordered, including archived. undefined while loading. */
export function useCategories(): Category[] | undefined {
  return useLiveQuery(() => listCategories(true), []);
}

export function useCategoryMap(): Map<string, Category> | undefined {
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
