import { describe, expect, it } from 'vitest';
import type { Category, Transaction } from '@/db/types';
import {
  byCategory,
  cumulativeDaily,
  filterTransactions,
  groupByDay,
  highlights,
  monthDelta,
  paceSeries,
  recent,
  totalForMonth,
} from '@/lib/aggregate';

const cat = (id: string, name: string): Category => ({
  id,
  name,
  icon: 'utensils',
  color: '#F97316',
  order: 0,
  archived: false,
  createdAt: '2026-01-01T00:00:00.000Z',
});
const food = cat('food', 'อาหาร');
const car = cat('car', 'เดินทาง');
const cats = [food, car];

let seq = 0;
const tx = (date: string, amount: number, categoryId = 'food', title?: string): Transaction => {
  seq += 1;
  return {
    id: `t${seq}`,
    type: 'expense',
    amount,
    categoryId,
    date,
    title,
    source: 'manual',
    createdAt: `2026-01-01T00:00:${String(seq).padStart(2, '0')}.000Z`,
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
};

const data = [
  tx('2026-11-01', 10000),
  tx('2026-11-15', 20000, 'car'),
  tx('2026-12-01', 5000),
  tx('2026-12-01', 15000, 'car', 'แท็กซี่'),
  tx('2026-12-03', 30000),
  { ...tx('2026-12-04', 99999), type: 'income' as const },
];

describe('totals by month', () => {
  it('sums expenses only for the month', () => {
    expect(totalForMonth(data, '2026-12')).toBe(50000);
    expect(totalForMonth(data, '2026-11')).toBe(30000);
    expect(totalForMonth(data, '2026-10')).toBe(0);
  });
});

describe('by category', () => {
  it('ranks by amount with percent of total', () => {
    const dec = data.filter((t) => t.date.startsWith('2026-12'));
    const res = byCategory(dec, cats);
    expect(res.map((r) => [r.categoryId, r.amount, r.count])).toEqual([
      ['food', 35000, 2],
      ['car', 15000, 1],
    ]);
    expect(res[0]!.percent).toBeCloseTo(70);
    expect(res[1]!.percent).toBeCloseTo(30);
    expect(res[0]!.category?.name).toBe('อาหาร');
    expect(res.reduce((s, r) => s + r.percent, 0)).toBeCloseTo(100);
  });
});

describe('cumulative daily series', () => {
  it('accumulates by day and stops at today', () => {
    const dec = cumulativeDaily(data, '2026-12');
    expect(dec).toHaveLength(31);
    expect(dec.slice(0, 4)).toEqual([20000, 20000, 50000, 50000]);
    expect(dec[30]).toBe(50000);
    expect(cumulativeDaily(data, '2026-12', 2)).toEqual([20000, 20000]);
  });
  it('builds a pace series with the previous month', () => {
    const series = paceSeries(data, '2026-12', data, '2026-11', 3);
    expect(series).toHaveLength(31);
    expect(series[2]).toEqual({ day: 3, current: 50000, previous: 10000 });
    expect(series[3]!.current).toBeUndefined();
    expect(series[29]!.previous).toBe(30000);
    expect(series[30]!.previous).toBeUndefined(); // November has 30 days
  });
});

describe('delta vs previous month', () => {
  it('computes amount and percent', () => {
    expect(monthDelta(50000, 30000, true)).toEqual({
      amount: 20000,
      percent: (20000 / 30000) * 100,
    });
    expect(monthDelta(15000, 30000, true)!.amount).toBe(-15000);
  });
  it('is hidden when there is no previous data', () => {
    expect(monthDelta(50000, 0, false)).toBeNull();
    expect(monthDelta(50000, 0, true)).toBeNull();
  });
});

describe('empty month', () => {
  it('returns zeros and empty lists', () => {
    expect(totalForMonth([], '2026-12')).toBe(0);
    expect(byCategory([], cats)).toEqual([]);
    expect(cumulativeDaily([], '2026-02')).toEqual(new Array(28).fill(0));
    const h = highlights([], cats, '2026-12');
    expect(h).toEqual({ topCategory: undefined, biggest: undefined, averagePerDay: 0, count: 0 });
    expect(groupByDay([])).toEqual([]);
  });
});

describe('highlights, recent and grouping', () => {
  it('highlights the month', () => {
    const h = highlights(data, cats, '2026-12', 4);
    expect(h.topCategory?.categoryId).toBe('food');
    expect(h.biggest?.amount).toBe(30000);
    expect(h.averagePerDay).toBe(12500);
    expect(h.count).toBe(3);
  });
  it('recent returns newest first', () => {
    expect(recent(data, 2).map((t) => t.date)).toEqual(['2026-12-04', '2026-12-03']);
  });
  it('groups by day with totals', () => {
    const dec = data.filter((t) => t.date.startsWith('2026-12') && t.type === 'expense');
    const g = groupByDay(dec);
    expect(g.map((x) => [x.date, x.total, x.items.length])).toEqual([
      ['2026-12-03', 30000, 1],
      ['2026-12-01', 20000, 2],
    ]);
  });
  it('filters by categories and title search', () => {
    expect(filterTransactions(data, { categoryIds: ['car'] })).toHaveLength(2);
    expect(filterTransactions(data, { search: 'แท็ก' })).toHaveLength(1);
    expect(filterTransactions(data, {})).toHaveLength(data.length);
    // Category names match too, case-insensitively.
    const names = new Map([['car', 'Transport']]);
    expect(filterTransactions(data, { search: 'TRANS', categoryNames: names })).toHaveLength(2);
    expect(filterTransactions(data, { search: 'TRANS' })).toHaveLength(0);
  });
  it('filters to subscription transactions only', () => {
    const rec = { ...data[0]!, id: 'rec', source: 'recurring' as const };
    expect(filterTransactions([...data, rec], { recurringOnly: true })).toEqual([rec]);
  });
});
