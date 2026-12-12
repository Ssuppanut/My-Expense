import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import {
  countRecordedCharges,
  createRecurringRule,
  fillMissingCharges,
  importCsvRows,
  listCategories,
  updateRecurringRule,
  type RuleInput,
} from '@/db/repo';
import { runSubscriptions } from '@/db/subscriptions';
import { parseTransactionsCSV, serializeTransactionsCSV } from '@/lib/csv';
import { nextDueDate, upcomingInMonth } from '@/lib/subscriptions';

const at = (iso: string) => new Date(`${iso}T12:00:00`);
const NOW = at('2026-12-12');
let categoryId = '';

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
  categoryId = (await listCategories())[0]!.id;
});

const input = (patch: Partial<RuleInput> = {}): RuleInput => ({
  title: 'Netflix',
  amount: 10000,
  categoryId,
  cycle: 'monthly',
  startDate: '2026-10-05',
  ...patch,
});

const charges = async () =>
  (await db.transactions.orderBy('date').toArray()).map(({ date, amount, title }) => ({
    date,
    amount,
    title,
  }));

async function billWithCharges() {
  const rule = await createRecurringRule(input(), NOW);
  await runSubscriptions(db, NOW);
  return rule;
}

describe('editing a bill', () => {
  it('leaves recorded expenses alone unless asked', async () => {
    const rule = await billWithCharges();
    expect(await updateRecurringRule(rule.id, input({ amount: 15000 }), {}, NOW)).toBe(0);
    expect((await charges()).map((c) => c.amount)).toEqual([10000, 10000, 10000]);
  });

  it('can update every recorded expense', async () => {
    const rule = await billWithCharges();
    const changed = await updateRecurringRule(
      rule.id,
      input({ amount: 15000, title: 'Netflix HD' }),
      { charges: 'all' },
      NOW,
    );
    expect(changed).toBe(3);
    expect(await charges()).toEqual(
      ['2026-10-05', '2026-11-05', '2026-12-05'].map((date) => ({
        date,
        amount: 15000,
        title: 'Netflix HD',
      })),
    );
  });

  it('can update from this month on only', async () => {
    const rule = await billWithCharges();
    expect(await countRecordedCharges(rule.id, NOW)).toEqual({ total: 3, thisMonth: 1 });
    await updateRecurringRule(rule.id, input({ amount: 15000 }), { charges: 'thisMonth' }, NOW);
    expect((await charges()).map((c) => c.amount)).toEqual([10000, 10000, 15000]);
  });

  it('moves recorded expenses to the new billing day when updating them', async () => {
    const rule = await billWithCharges();
    await updateRecurringRule(rule.id, input({ startDate: '2026-10-08' }), { charges: 'all' }, NOW);
    expect((await charges()).map((c) => c.date)).toEqual([
      '2026-10-08',
      '2026-11-08',
      '2026-12-08',
    ]);
  });

  it('never records a month twice after the billing day moves later', async () => {
    const rule = await billWithCharges();
    await updateRecurringRule(rule.id, input({ startDate: '2026-10-20' }), { charges: 'all' }, NOW);
    // December stays on the 5th: an expense is never moved into the future.
    expect((await charges()).map((c) => c.date)).toEqual([
      '2026-10-20',
      '2026-11-20',
      '2026-12-05',
    ]);
    const saved = (await db.recurringRules.get(rule.id))!;
    expect(upcomingInMonth([saved], '2026-12', '2026-12-12')).toEqual([]);
    expect(nextDueDate(saved, '2026-12-12')).toBe('2027-01-20');
    expect(await runSubscriptions(db, at('2026-12-25'))).toEqual([]);
    expect(await fillMissingCharges(rule.id, {}, at('2026-12-25'))).toEqual([]);
    expect((await runSubscriptions(db, at('2027-01-21'))).map((t) => t.date)).toEqual([
      '2027-01-20',
    ]);
  });
});

describe('CSV with bills', () => {
  it('restores bills and their link to the expenses, without duplicates', async () => {
    const rule = await billWithCharges();
    const cats = await listCategories();
    const csv = serializeTransactionsCSV(
      await db.transactions.toArray(),
      cats,
      await db.recurringRules.toArray(),
    );
    await db.transactions.clear();
    await db.recurringRules.clear();

    const parsed = parseTransactionsCSV(csv, cats);
    expect(parsed.errors).toEqual([]);
    expect(await importCsvRows(parsed.rows, parsed.bills)).toEqual({ items: 3, bills: 1 });
    expect(await db.recurringRules.toArray()).toMatchObject([
      { id: rule.id, title: 'Netflix', amount: 10000, startDate: '2026-10-05', status: 'active' },
    ]);
    expect(await countRecordedCharges(rule.id, NOW)).toEqual({ total: 3, thisMonth: 1 });
    expect(await runSubscriptions(db, NOW)).toEqual([]);

    // The same file again adds neither the bill nor its charges a second time.
    expect(await importCsvRows(parsed.rows, parsed.bills)).toEqual({ items: 0, bills: 0 });
  });

  it('links expenses from an older CSV to a bill that is created again', async () => {
    const cats = await listCategories();
    const old = `date,amount,title,category\r\n2026-10-05,100.00,Netflix,${'Food'}\r\n2026-11-05,100.00,Netflix,Food\r\n`;
    const parsed = parseTransactionsCSV(old, cats);
    await importCsvRows(parsed.rows, parsed.bills);

    const rule = await createRecurringRule(input(), NOW);
    await runSubscriptions(db, NOW);
    expect((await charges()).map((c) => c.date)).toEqual([
      '2026-10-05',
      '2026-11-05',
      '2026-12-05',
    ]);
    expect((await countRecordedCharges(rule.id, NOW)).total).toBe(3);
  });
});
