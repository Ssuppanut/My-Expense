import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import {
  createRecurringRule,
  deleteTransaction,
  endRecurringRuleToday,
  listCategories,
  pauseRecurringRule,
  resumeRecurringRule,
  updateRecurringRule,
} from '@/db/repo';
import { runSubscriptions } from '@/db/subscriptions';
import type { RecurringRule } from '@/db/types';
import {
  dueGroup,
  initialGeneratedThrough,
  isEnded,
  monthlyEquivalent,
  nextDueDate,
  occurrenceDate,
  occurrencesInRange,
  summarize,
} from '@/lib/subscriptions';

const rule = (over: Partial<RecurringRule> = {}): RecurringRule => ({
  id: 'r1',
  title: 'Netflix',
  amount: 41900,
  categoryId: 'c1',
  cycle: 'monthly',
  startDate: '2026-01-31',
  status: 'active',
  generatedThrough: '2026-01-30',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...over,
});

describe('occurrence dates', () => {
  it('monthly keeps the start day and clamps short months', () => {
    const dates = [0, 1, 2, 3].map((n) => occurrenceDate('2026-01-31', 'monthly', n));
    expect(dates).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  });
  it('yearly Feb 29 clamps to Feb 28 in common years', () => {
    const dates = [0, 1, 2, 3, 4].map((n) => occurrenceDate('2024-02-29', 'yearly', n));
    expect(dates).toEqual(['2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29']);
  });
  it('lists occurrences in a range and stops at the end date', () => {
    const r = rule({ startDate: '2026-01-15', endDate: '2026-04-15' });
    expect(occurrencesInRange(r, '2026-02-01', '2026-12-31')).toEqual([
      '2026-02-15',
      '2026-03-15',
      '2026-04-15',
    ]);
    expect(occurrencesInRange(r, '2025-01-01', '2026-01-14')).toEqual([]);
  });
});

describe('next due date', () => {
  const today = '2026-12-09';
  it('monthly with clamping', () => {
    expect(nextDueDate(rule({ startDate: '2026-01-31' }), '2027-02-01')).toBe('2027-02-28');
    expect(nextDueDate(rule({ startDate: '2026-01-09' }), today)).toBe('2026-12-09');
    expect(nextDueDate(rule({ startDate: '2026-01-08' }), today)).toBe('2027-01-08');
  });
  it('yearly from Feb 29', () => {
    const r = rule({ cycle: 'yearly', startDate: '2024-02-29' });
    expect(nextDueDate(r, today)).toBe('2027-02-28');
    expect(nextDueDate(r, '2027-03-01')).toBe('2028-02-29');
  });
  it('future start date', () => {
    expect(nextDueDate(rule({ startDate: '2027-03-01' }), today)).toBe('2027-03-01');
  });
  it('none once the end date is reached', () => {
    const r = rule({ startDate: '2026-01-20', endDate: '2026-12-15' });
    expect(nextDueDate(r, today)).toBeNull();
    expect(isEnded(r, today)).toBe(true);
    const r2 = rule({ startDate: '2026-01-20', endDate: '2026-12-25' });
    expect(nextDueDate(r2, today)).toBe('2026-12-20');
    expect(isEnded(r2, today)).toBe(false);
    expect(isEnded(rule({ endDate: '2026-12-08' }), today)).toBe(true);
  });
  it('none while paused', () => {
    expect(nextDueDate(rule({ status: 'paused' }), today)).toBeNull();
  });
});

describe('totals', () => {
  const today = '2026-12-09';
  const rules = [
    rule({ id: 'a', amount: 30000, startDate: '2026-01-05' }), // due Dec 5 (past)
    rule({ id: 'b', amount: 10000, startDate: '2026-01-20' }), // due Dec 20
    rule({ id: 'c', amount: 120000, cycle: 'yearly', startDate: '2025-12-25' }), // due Dec 25
    rule({ id: 'd', amount: 50000, status: 'paused', startDate: '2026-01-10' }),
    rule({ id: 'e', amount: 70000, startDate: '2026-01-01', endDate: '2026-11-30' }),
    rule({ id: 'f', amount: 2000, startDate: '2026-01-03' }), // due Jan 3, inside 30 days
  ];
  it('normalizes yearly amounts to a twelfth', () => {
    expect(monthlyEquivalent({ amount: 120000, cycle: 'yearly' })).toBe(10000);
    expect(monthlyEquivalent({ amount: 41900, cycle: 'monthly' })).toBe(41900);
  });
  it('sums only active, not ended rules', () => {
    const s = summarize(rules, today);
    expect(s.perMonth).toBe(30000 + 10000 + 10000 + 2000);
    expect(s.perYear).toBe(s.perMonth * 12);
    expect(s.dueThisMonth).toBe(30000 + 10000 + 120000 + 2000);
    expect(s.remainingThisMonth).toBe(10000 + 120000);
    // Dec 9 through Jan 7: b Dec 20, c Dec 25, f Jan 3, a Jan 5.
    expect(s.next30Days).toBe(10000 + 120000 + 2000 + 30000);
  });
  it('rounds the monthly total only once', () => {
    const thirds = [1, 2, 3].map((i) =>
      rule({ id: `y${i}`, amount: 100, cycle: 'yearly', startDate: '2026-03-01' }),
    );
    expect(summarize(thirds, today).perMonth).toBe(25);
  });
  it('groups due dates', () => {
    expect(dueGroup('2026-12-09', today)).toBe('today');
    expect(dueGroup('2026-12-16', today)).toBe('week');
    expect(dueGroup('2026-12-17', today)).toBe('month');
    expect(dueGroup('2026-12-31', today)).toBe('month');
    expect(dueGroup('2026-12-12', today)).toBe('week');
    expect(dueGroup('2027-01-20', today)).toBe('later');
  });
  it('sets generatedThrough for a new rule with and without back-fill', () => {
    expect(initialGeneratedThrough('2026-10-01', today, false)).toBe('2026-12-08');
    expect(initialGeneratedThrough('2026-10-01', today, true)).toBe('2026-09-30');
    expect(initialGeneratedThrough('2027-01-15', today, false)).toBe('2027-01-14');
  });
});

describe('generator', () => {
  let categoryId = '';
  beforeEach(async () => {
    db.close();
    await db.delete();
    await db.open();
    categoryId = (await listCategories())[0]!.id;
  });
  const at = (iso: string) => new Date(`${iso}T09:00:00`);
  const input = (over: Partial<RecurringRule> = {}) => ({
    title: 'Spotify',
    amount: 12900,
    categoryId,
    cycle: 'monthly' as const,
    startDate: '2026-10-05',
    ...over,
  });
  const recorded = async () =>
    (await db.transactions.filter((t) => t.source === 'recurring').sortBy('date')).map(
      (t) => t.date,
    );

  it('back-fills from the start date when asked, and is idempotent', async () => {
    await createRecurringRule(input(), true, at('2026-12-09'));
    const first = await runSubscriptions(db, at('2026-12-09'));
    expect(first.map((t) => t.date)).toEqual(['2026-10-05', '2026-11-05', '2026-12-05']);
    expect(first[0]).toMatchObject({ title: 'Spotify', amount: 12900, source: 'recurring' });
    expect(await runSubscriptions(db, at('2026-12-09'))).toEqual([]);
    expect(await recorded()).toHaveLength(3);
    const [r] = await db.recurringRules.toArray();
    expect(r!.generatedThrough).toBe('2026-12-09');
  });

  it('without back-fill only records from today on', async () => {
    await createRecurringRule(input({ startDate: '2026-10-09' }), false, at('2026-12-09'));
    expect((await runSubscriptions(db, at('2026-12-09'))).map((t) => t.date)).toEqual([
      '2026-12-09',
    ]);
    expect((await runSubscriptions(db, at('2027-01-10'))).map((t) => t.date)).toEqual([
      '2027-01-09',
    ]);
  });

  it('never re-creates a deleted transaction', async () => {
    await createRecurringRule(input(), true, at('2026-12-09'));
    const created = await runSubscriptions(db, at('2026-12-09'));
    await deleteTransaction(created[1]!.id);
    await runSubscriptions(db, at('2026-12-09'));
    await runSubscriptions(db, at('2026-12-10'));
    expect(await recorded()).toEqual(['2026-10-05', '2026-12-05']);
  });

  it('pause then resume does not back-fill missed periods', async () => {
    const r = await createRecurringRule(input(), false, at('2026-10-01'));
    await runSubscriptions(db, at('2026-10-06'));
    await pauseRecurringRule(r.id);
    expect(await runSubscriptions(db, at('2026-11-20'))).toEqual([]);
    await resumeRecurringRule(r.id, at('2026-12-20'));
    expect(await runSubscriptions(db, at('2026-12-20'))).toEqual([]);
    expect((await runSubscriptions(db, at('2027-01-05'))).map((t) => t.date)).toEqual([
      '2027-01-05',
    ]);
    expect(await recorded()).toEqual(['2026-10-05', '2027-01-05']);
  });

  it('stops at the end date', async () => {
    const r = await createRecurringRule(input(), true, at('2026-10-01'));
    await runSubscriptions(db, at('2026-11-05'));
    await endRecurringRuleToday(r.id, at('2026-11-05'));
    await runSubscriptions(db, at('2027-03-01'));
    expect(await recorded()).toEqual(['2026-10-05', '2026-11-05']);
    const stored = await db.recurringRules.get(r.id);
    expect(stored!.endDate).toBe('2026-11-05');
    expect(isEnded(stored!, '2026-11-06')).toBe(true);
  });

  it('editing only changes future occurrences', async () => {
    const r = await createRecurringRule(input(), true, at('2026-11-10'));
    await runSubscriptions(db, at('2026-11-10'));
    await updateRecurringRule(r.id, { ...input(), amount: 15900, title: 'Spotify Duo' });
    await runSubscriptions(db, at('2026-12-06'));
    const txs = await db.transactions.filter((t) => t.source === 'recurring').sortBy('date');
    expect(txs.map((t) => [t.date, t.amount, t.title])).toEqual([
      ['2026-10-05', 12900, 'Spotify'],
      ['2026-11-05', 12900, 'Spotify'],
      ['2026-12-05', 15900, 'Spotify Duo'],
    ]);
  });

  it('records yearly bills once a year', async () => {
    await createRecurringRule(
      input({ cycle: 'yearly', startDate: '2024-02-29', amount: 99900 }),
      true,
      at('2026-12-09'),
    );
    expect((await runSubscriptions(db, at('2026-12-09'))).map((t) => t.date)).toEqual([
      '2024-02-29',
      '2025-02-28',
      '2026-02-28',
    ]);
  });
});
