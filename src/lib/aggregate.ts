/** Pure aggregation functions. No DB or React here so everything is unit testable. */
import type { Category, Transaction } from '@/db/types';
import { daysInMonth } from './dates';

export const expensesOnly = (txs: Transaction[]): Transaction[] =>
  txs.filter((t) => t.type === 'expense');

export function inMonth(txs: Transaction[], month: string): Transaction[] {
  return txs.filter((t) => t.date.startsWith(`${month}-`));
}

/** Total expense satang for a month. */
export function totalForMonth(txs: Transaction[], month: string): number {
  return expensesOnly(inMonth(txs, month)).reduce((sum, t) => sum + t.amount, 0);
}

export interface Delta {
  amount: number;
  /** percent change, null when previous total is 0 */
  percent: number | null;
}

/** Change vs the previous month. null when there is no previous data. */
export function monthDelta(current: number, previous: number, hasPrevious: boolean): Delta | null {
  if (!hasPrevious || previous <= 0) return null;
  const amount = current - previous;
  return { amount, percent: (amount / previous) * 100 };
}

export interface CategoryTotal {
  categoryId: string;
  category?: Category;
  amount: number;
  /** 0-100 share of the month total */
  percent: number;
  count: number;
}

/** Totals by category, ranked by amount descending. */
export function byCategory(
  txs: Transaction[],
  categories: Map<string, Category> | Category[],
): CategoryTotal[] {
  const map =
    categories instanceof Map ? categories : new Map(categories.map((c) => [c.id, c] as const));
  const totals = new Map<string, { amount: number; count: number }>();
  let grand = 0;
  for (const t of expensesOnly(txs)) {
    const cur = totals.get(t.categoryId) ?? { amount: 0, count: 0 };
    cur.amount += t.amount;
    cur.count += 1;
    totals.set(t.categoryId, cur);
    grand += t.amount;
  }
  return [...totals.entries()]
    .map(([categoryId, { amount, count }]) => ({
      categoryId,
      category: map.get(categoryId),
      amount,
      count,
      percent: grand > 0 ? (amount / grand) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount || a.categoryId.localeCompare(b.categoryId));
}

export interface PacePoint {
  day: number;
  /** cumulative satang for this month; undefined after `today` */
  current?: number;
  /** cumulative satang for the previous month; undefined after its last day */
  previous?: number;
}

/** Cumulative daily totals (day index 1..N). */
export function cumulativeDaily(txs: Transaction[], month: string, upToDay?: number): number[] {
  const n = daysInMonth(month);
  const perDay = new Array<number>(n).fill(0);
  for (const t of expensesOnly(inMonth(txs, month))) {
    const d = Number(t.date.slice(8, 10));
    if (d >= 1 && d <= n) perDay[d - 1]! += t.amount;
  }
  const limit = Math.min(upToDay ?? n, n);
  const out: number[] = [];
  let run = 0;
  for (let i = 0; i < limit; i++) {
    run += perDay[i]!;
    out.push(run);
  }
  return out;
}

/**
 * Pace series for the chart: this month vs last month by day of month.
 * For the current month, the line stops at today.
 */
export function paceSeries(
  current: Transaction[],
  currentMonth: string,
  previous: Transaction[],
  previousMonth: string,
  todayDay?: number,
): PacePoint[] {
  const cur = cumulativeDaily(current, currentMonth, todayDay);
  const prev = cumulativeDaily(previous, previousMonth);
  const n = Math.max(daysInMonth(currentMonth), prev.length);
  const out: PacePoint[] = [];
  for (let i = 0; i < n; i++) {
    out.push({ day: i + 1, current: cur[i], previous: prev[i] });
  }
  return out;
}

export interface Highlights {
  topCategory?: CategoryTotal;
  biggest?: Transaction;
  averagePerDay: number;
  count: number;
}

/**
 * Highlights for a month. Average per day uses elapsed days for the current month
 * (`elapsedDays`), otherwise all days of the month.
 */
export function highlights(
  txs: Transaction[],
  categories: Map<string, Category> | Category[],
  month: string,
  elapsedDays?: number,
): Highlights {
  const exp = expensesOnly(inMonth(txs, month));
  const total = exp.reduce((s, t) => s + t.amount, 0);
  const days = Math.max(1, elapsedDays ?? daysInMonth(month));
  let biggest: Transaction | undefined;
  for (const t of exp) if (!biggest || t.amount > biggest.amount) biggest = t;
  return {
    topCategory: byCategory(exp, categories)[0],
    biggest,
    averagePerDay: Math.round(total / days),
    count: exp.length,
  };
}

/** Newest first: by date, then creation time. */
export function sortNewestFirst(txs: Transaction[]): Transaction[] {
  return [...txs].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
}

export function recent(txs: Transaction[], n = 5): Transaction[] {
  return sortNewestFirst(txs).slice(0, n);
}

export interface DayGroup {
  date: string;
  total: number;
  items: Transaction[];
}

/** Group by day, newest day first, with daily totals. */
export function groupByDay(txs: Transaction[]): DayGroup[] {
  const groups = new Map<string, DayGroup>();
  for (const t of sortNewestFirst(txs)) {
    let g = groups.get(t.date);
    if (!g) {
      g = { date: t.date, total: 0, items: [] };
      groups.set(t.date, g);
    }
    g.items.push(t);
    if (t.type === 'expense') g.total += t.amount;
  }
  return [...groups.values()];
}

export interface TransactionFilter {
  categoryIds?: string[];
  /** matches the item title or the category name */
  search?: string;
  /** displayed category names by id, for the search */
  categoryNames?: Map<string, string>;
  /** only transactions created by subscriptions */
  recurringOnly?: boolean;
}

export function filterTransactions<
  T extends Pick<Transaction, 'categoryId'> & Partial<Pick<Transaction, 'title' | 'source'>>,
>(txs: T[], f: TransactionFilter): T[] {
  const q = f.search?.trim().toLocaleLowerCase();
  const cats = f.categoryIds && f.categoryIds.length > 0 ? new Set(f.categoryIds) : null;
  const matches = (t: T) =>
    (t.title ?? '').toLocaleLowerCase().includes(q!) ||
    (f.categoryNames?.get(t.categoryId) ?? '').toLocaleLowerCase().includes(q!);
  return txs.filter(
    (t) =>
      (!cats || cats.has(t.categoryId)) &&
      (!f.recurringOnly || t.source === 'recurring') &&
      (!q || matches(t)),
  );
}
