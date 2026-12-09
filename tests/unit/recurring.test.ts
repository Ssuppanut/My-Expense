import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import { planRecurring, runRecurring } from '@/db/recurring';
import { deleteTransaction, listCategories, saveRecurringRule } from '@/db/repo';
import type { RecurringRule } from '@/db/types';

const rule = (over: Partial<RecurringRule> = {}): RecurringRule => ({
  id: 'r1',
  amount: 850000,
  categoryId: 'home',
  dayOfMonth: 31,
  startMonth: '2025-12',
  active: true,
  ...over,
});

describe('planRecurring (pure)', () => {
  it('clamps day 31 to the last day of February', () => {
    const plan = planRecurring([rule({ startMonth: '2025-02' })], '2025-03-31', () => false);
    expect(plan.map((p) => p.date)).toEqual(['2025-02-28', '2025-03-31']);
    const leap = planRecurring([rule({ startMonth: '2024-02' })], '2024-02-29', () => false);
    expect(leap.map((p) => p.date)).toEqual(['2024-02-29']);
  });

  it('only includes occurrences that are due by today', () => {
    const plan = planRecurring(
      [rule({ dayOfMonth: 15, startMonth: '2026-11' })],
      '2026-12-09',
      () => false,
    );
    expect(plan.map((p) => p.date)).toEqual(['2026-11-15']);
  });

  it('skips inactive rules and handled months', () => {
    expect(planRecurring([rule({ active: false })], '2026-12-31', () => false)).toEqual([]);
    const plan = planRecurring([rule()], '2026-01-31', (_, m) => m === '2025-12');
    expect(plan.map((p) => p.month)).toEqual(['2026-01']);
  });

  it('returns nothing when the start month is in the future', () => {
    expect(planRecurring([rule({ startMonth: '2027-01' })], '2026-12-09', () => false)).toEqual([]);
  });
});

describe('runRecurring (db)', () => {
  beforeEach(async () => {
    db.close();
    await db.delete();
    await db.open();
  });

  it('creates missing transactions with source recurring, and running twice creates no duplicates', async () => {
    const [cat] = await listCategories();
    await saveRecurringRule({ ...rule({ categoryId: cat!.id, startMonth: '2026-01' }), id: 'r1' });
    const now = new Date(2026, 2, 31); // 2026-03-31
    const first = await runRecurring(db, now);
    expect(first.map((t) => t.date)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31']);
    expect(first.every((t) => t.source === 'recurring' && t.recurringId === 'r1')).toBe(true);

    const second = await runRecurring(db, now);
    expect(second).toEqual([]);
    expect(await db.transactions.count()).toBe(3);
  });

  it('is safe when run concurrently', async () => {
    const [cat] = await listCategories();
    await saveRecurringRule({ ...rule({ categoryId: cat!.id, startMonth: '2026-01' }), id: 'r1' });
    const now = new Date(2026, 1, 28);
    await Promise.all([runRecurring(db, now), runRecurring(db, now)]);
    await runRecurring(db, now);
    expect(await db.transactions.count()).toBe(2);
  });

  it('does not duplicate when a transaction for the rule already exists that month', async () => {
    const [cat] = await listCategories();
    await saveRecurringRule({
      ...rule({ categoryId: cat!.id, startMonth: '2026-03', dayOfMonth: 1 }),
      id: 'r1',
    });
    await db.transactions.add({
      id: 'manual-copy',
      type: 'expense',
      amount: 1,
      categoryId: cat!.id,
      date: '2026-03-05',
      source: 'recurring',
      recurringId: 'r1',
      createdAt: '',
      updatedAt: '',
    });
    expect(await runRecurring(db, new Date(2026, 2, 10))).toEqual([]);
  });

  it('does not re-create an occurrence the user deleted', async () => {
    const [cat] = await listCategories();
    await saveRecurringRule({
      ...rule({ categoryId: cat!.id, startMonth: '2026-03', dayOfMonth: 1 }),
      id: 'r1',
    });
    const [tx] = await runRecurring(db, new Date(2026, 2, 10));
    await deleteTransaction(tx!.id);
    expect(await runRecurring(db, new Date(2026, 2, 11))).toEqual([]);
  });

  it('skips inactive rules', async () => {
    const [cat] = await listCategories();
    await saveRecurringRule({ ...rule({ categoryId: cat!.id, active: false }), id: 'r1' });
    expect(await runRecurring(db, new Date(2026, 2, 31))).toEqual([]);
  });
});
