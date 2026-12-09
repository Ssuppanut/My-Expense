import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import {
  countMissingCharges,
  createRecurringRule,
  deleteTransaction,
  fillMissingCharges,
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
  missingOccurrences,
  monthlyEquivalent,
  nextDueDate,
  occurrenceDate,
  occurrencesInRange,
  summarize,
  upcomingInMonth,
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
  it('sets generatedThrough for a new rule to the day before the start date', () => {
    expect(initialGeneratedThrough('2026-10-01')).toBe('2026-09-30');
    expect(initialGeneratedThrough('2027-01-15')).toBe('2027-01-14');
    expect(initialGeneratedThrough('2026-03-01')).toBe('2026-02-28');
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

  it('records every billing date from a past start date, and is idempotent', async () => {
    await createRecurringRule(input(), at('2026-12-09'));
    const first = await runSubscriptions(db, at('2026-12-09'));
    expect(first.map((t) => t.date)).toEqual(['2026-10-05', '2026-11-05', '2026-12-05']);
    expect(first[0]).toMatchObject({ title: 'Spotify', amount: 12900, source: 'recurring' });
    expect(await runSubscriptions(db, at('2026-12-09'))).toEqual([]);
    expect(await recorded()).toHaveLength(3);
    const [r] = await db.recurringRules.toArray();
    expect(r!.generatedThrough).toBe('2026-12-09');
  });

  it('clamps monthly dates and stops at the end date', async () => {
    await createRecurringRule(
      input({ startDate: '2026-08-31', endDate: '2026-11-30' }),
      at('2026-12-09'),
    );
    expect((await runSubscriptions(db, at('2026-12-09'))).map((t) => t.date)).toEqual([
      '2026-08-31',
      '2026-09-30',
      '2026-10-31',
      '2026-11-30',
    ]);
    expect(await runSubscriptions(db, at('2027-01-31'))).toEqual([]);
  });

  it('never re-creates a deleted transaction', async () => {
    await createRecurringRule(input(), at('2026-12-09'));
    const created = await runSubscriptions(db, at('2026-12-09'));
    await deleteTransaction(created[1]!.id);
    await runSubscriptions(db, at('2026-12-09'));
    await runSubscriptions(db, at('2026-12-10'));
    expect(await recorded()).toEqual(['2026-10-05', '2026-12-05']);
  });

  it('pause then resume does not back-fill missed periods', async () => {
    const r = await createRecurringRule(input(), at('2026-10-01'));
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
    const r = await createRecurringRule(input(), at('2026-10-01'));
    await runSubscriptions(db, at('2026-11-05'));
    await endRecurringRuleToday(r.id, at('2026-11-05'));
    await runSubscriptions(db, at('2027-03-01'));
    expect(await recorded()).toEqual(['2026-10-05', '2026-11-05']);
    const stored = await db.recurringRules.get(r.id);
    expect(stored!.endDate).toBe('2026-11-05');
    expect(isEnded(stored!, '2026-11-06')).toBe(true);
  });

  it('editing only changes future occurrences', async () => {
    const r = await createRecurringRule(input(), at('2026-11-10'));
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
      at('2026-12-09'),
    );
    expect((await runSubscriptions(db, at('2026-12-09'))).map((t) => t.date)).toEqual([
      '2024-02-29',
      '2025-02-28',
      '2026-02-28',
    ]);
  });
});

describe('missing occurrences', () => {
  const today = '2026-12-09';
  const r = rule({ id: 'm', startDate: '2026-09-15' });
  const tx = (date: string, recurringId = 'm') => ({ date, recurringId });
  it('returns nothing when every charge exists', () => {
    const all = ['2026-09-15', '2026-10-15', '2026-11-15'].map((d) => tx(d));
    expect(missingOccurrences(r, all, today)).toEqual([]);
  });
  it('returns the dates that have no charge', () => {
    expect(missingOccurrences(r, [tx('2026-10-15')], today)).toEqual(['2026-09-15', '2026-11-15']);
  });
  it('ignores charges of other rules and other dates', () => {
    const others = [tx('2026-09-15', 'other'), tx('2026-09-16')];
    expect(missingOccurrences(r, others, today)).toEqual([
      '2026-09-15',
      '2026-10-15',
      '2026-11-15',
    ]);
  });
  it('stops at the end date and at today', () => {
    expect(missingOccurrences({ ...r, endDate: '2026-10-20' }, [], today)).toEqual([
      '2026-09-15',
      '2026-10-15',
    ]);
    expect(missingOccurrences(r, [], '2026-11-15')).toEqual([
      '2026-09-15',
      '2026-10-15',
      '2026-11-15',
    ]);
  });
  it('clamps short months and handles yearly rules', () => {
    expect(missingOccurrences({ ...r, startDate: '2026-01-31' }, [], '2026-03-31')).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
    ]);
    const y = { ...r, cycle: 'yearly' as const, startDate: '2024-02-29' };
    expect(missingOccurrences(y, [tx('2025-02-28')], today)).toEqual(['2024-02-29', '2026-02-28']);
  });
});

describe('upcoming in a month', () => {
  const today = '2026-12-09';
  const dates = (rules: RecurringRule[], month: string) =>
    upcomingInMonth(rules, month, today).map((u) => `${u.rule.id}:${u.date}`);
  it('lists monthly bills after today in the current month', () => {
    const rules = [
      rule({ id: 'a', startDate: '2026-01-05' }), // Dec 5 is past
      rule({ id: 'b', startDate: '2026-01-20' }),
      rule({ id: 't', startDate: '2026-01-09' }), // today is already recorded
    ];
    expect(dates(rules, '2026-12')).toEqual(['b:2026-12-20']);
  });
  it('includes yearly bills only in their month, with the Feb clamp', () => {
    const y = rule({ id: 'y', cycle: 'yearly', startDate: '2024-02-29' });
    expect(dates([y], '2027-02')).toEqual(['y:2027-02-28']);
    expect(dates([y], '2027-03')).toEqual([]);
    const m = rule({ id: 'm', startDate: '2026-01-31' });
    expect(dates([m], '2027-02')).toEqual(['m:2027-02-28']);
  });
  it('excludes paused and ended rules and respects the end date', () => {
    const rules = [
      rule({ id: 'p', status: 'paused', startDate: '2026-01-20' }),
      rule({ id: 'e', startDate: '2026-01-20', endDate: '2026-11-30' }),
      rule({ id: 'x', startDate: '2026-01-20', endDate: '2026-12-15' }),
    ];
    expect(dates(rules, '2026-12')).toEqual([]);
  });
  it('returns nothing for past months', () => {
    expect(dates([rule({ startDate: '2026-01-20' })], '2026-11')).toEqual([]);
  });
});

describe('fill in past charges', () => {
  let categoryId = '';
  beforeEach(async () => {
    db.close();
    await db.delete();
    await db.open();
    categoryId = (await listCategories())[0]!.id;
  });
  const at = (iso: string) => new Date(`${iso}T09:00:00`);
  const oldRule = async (): Promise<RecurringRule> => {
    // An existing rule from before this change: no charges recorded before today.
    const r: RecurringRule = rule({
      id: 'old',
      categoryId,
      startDate: '2026-10-14',
      generatedThrough: '2026-12-08',
    });
    await db.recurringRules.add(r);
    return r;
  };
  const charges = async () =>
    (await db.transactions.where('recurringId').equals('old').sortBy('date')).map((t) => t.date);

  it('creates the missing charges once and never duplicates', async () => {
    await oldRule();
    expect(await countMissingCharges('old', at('2026-12-09'))).toBe(2);
    const created = await fillMissingCharges('old', {}, at('2026-12-09'));
    expect(created.map((t) => t.date)).toEqual(['2026-10-14', '2026-11-14']);
    expect(created[0]).toMatchObject({ source: 'recurring', recurringId: 'old', amount: 41900 });
    expect(await fillMissingCharges('old', {}, at('2026-12-09'))).toEqual([]);
    expect(await countMissingCharges('old', at('2026-12-09'))).toBe(0);
    await runSubscriptions(db, at('2026-12-14'));
    expect(await charges()).toEqual(['2026-10-14', '2026-11-14', '2026-12-14']);
  });

  it('re-creates a deleted charge only when asked', async () => {
    await oldRule();
    const created = await fillMissingCharges('old', {}, at('2026-12-09'));
    await deleteTransaction(created[0]!.id);
    await runSubscriptions(db, at('2026-12-10'));
    expect(await charges()).toEqual(['2026-11-14']);
    await fillMissingCharges('old', {}, at('2026-12-10'));
    expect(await charges()).toEqual(['2026-10-14', '2026-11-14']);
  });

  it('only fills before a date when moving the start date earlier', async () => {
    await oldRule();
    await db.recurringRules.update('old', { startDate: '2026-08-14' });
    const created = await fillMissingCharges('old', { before: '2026-10-14' }, at('2026-12-09'));
    expect(created.map((t) => t.date)).toEqual(['2026-08-14', '2026-09-14']);
  });

  it('a resumed rule does not record a filled date again', async () => {
    await oldRule();
    await pauseRecurringRule('old');
    await fillMissingCharges('old', {}, at('2026-12-14'));
    await resumeRecurringRule('old', at('2026-12-14'));
    await runSubscriptions(db, at('2026-12-14'));
    expect(await charges()).toEqual(['2026-10-14', '2026-11-14', '2026-12-14']);
  });
});
