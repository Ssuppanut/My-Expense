import { describe, expect, it } from 'vitest';
import { titleSuggestions } from '@/lib/titles';
import type { Transaction } from '@/db/types';

let n = 0;
const tx = (date: string, title: string | undefined, categoryId: string): Transaction => ({
  id: `t${++n}`,
  type: 'expense',
  amount: 100,
  categoryId,
  date,
  ...(title ? { title } : {}),
  source: 'manual',
  createdAt: `${date}T00:00:0${n % 10}.000Z`,
  updatedAt: `${date}T00:00:00.000Z`,
});

const txs = [
  tx('2026-12-01', 'Coffee', 'food'),
  tx('2026-12-05', 'coffee beans', 'shopping'),
  tx('2026-12-07', 'Coffee', 'drinks'),
  tx('2026-12-02', 'Netflix', 'fun'),
  tx('2026-12-03', undefined, 'food'),
  tx('2026-11-01', 'Iced coffee', 'food'),
];

describe('titleSuggestions', () => {
  it('matches typed text case-insensitively, most recent first, without duplicates', () => {
    expect(titleSuggestions(txs, 'cof')).toEqual([
      { title: 'Coffee', categoryId: 'drinks' },
      { title: 'coffee beans', categoryId: 'shopping' },
      { title: 'Iced coffee', categoryId: 'food' },
    ]);
  });
  it('suggests nothing for empty input or an exact match only', () => {
    expect(titleSuggestions(txs, '  ')).toEqual([]);
    expect(titleSuggestions(txs, 'netflix')).toEqual([]);
  });
  it('returns at most the limit', () => {
    const many = Array.from({ length: 9 }, (_, i) => tx(`2026-10-0${i + 1}`, `Item ${i}`, 'x'));
    expect(titleSuggestions(many, 'item')).toHaveLength(5);
  });
});
