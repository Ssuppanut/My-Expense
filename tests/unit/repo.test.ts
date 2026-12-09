import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import * as repo from '@/db/repo';
import { generateSampleData, scaleSampleAmount } from '@/db/seed';

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});

describe('seed', () => {
  it('creates the 8 default categories on first open', async () => {
    const cats = await repo.listCategories();
    expect(cats.map((c) => c.systemKey)).toEqual([
      'food',
      'transport',
      'home',
      'shopping',
      'bills',
      'health',
      'entertainment',
      'other',
    ]);
    // Defaults carry no stored name, so the name follows the language.
    expect(cats.every((c) => c.name === undefined)).toBe(true);
  });

  it('generates 3 months of sample data up to today', async () => {
    const cats = await repo.listCategories();
    const now = new Date(2026, 11, 9);
    const tx = generateSampleData(cats, now);
    const months = new Set(tx.map((t) => t.date.slice(0, 7)));
    expect([...months].sort()).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(tx.every((t) => t.date <= '2026-12-09')).toBe(true);
    expect(tx.every((t) => Number.isInteger(t.amount) && t.amount > 0)).toBe(true);
  });

  it('loads sample subscriptions: one yearly, one paused, one with an end date', async () => {
    await repo.loadSampleData(new Date(2026, 11, 9));
    const rules = await repo.listRecurringRules();
    expect(rules).toHaveLength(4);
    expect(rules.filter((r) => r.cycle === 'yearly')).toHaveLength(1);
    expect(rules.filter((r) => r.status === 'paused')).toHaveLength(1);
    expect(rules.filter((r) => r.endDate)).toHaveLength(1);
    expect(rules.every((r) => r.title.length > 0)).toBe(true);
    // Active sample bills record their past charges; the paused one does not.
    const active = rules.filter((r) => r.status === 'active');
    expect(active.every((r) => r.generatedThrough === '2026-12-09')).toBe(true);
    const charges = await db.transactions.filter((t) => t.source === 'recurring').toArray();
    expect(charges.length).toBeGreaterThan(6);
    expect(charges.some((t) => t.date.startsWith('2026-11'))).toBe(true);
    const paused = rules.find((r) => r.status === 'paused')!;
    expect(charges.some((t) => t.recurringId === paused.id)).toBe(false);
    const titled = await db.transactions.filter((t) => !!t.title).count();
    expect(titled).toBeGreaterThan(0);
  });

  it('scales sample amounts to the currency', () => {
    expect(scaleSampleAmount(419, 1, 2)).toBe(41900);
    expect(scaleSampleAmount(419, 0.03, 2)).toBe(1257);
    expect(scaleSampleAmount(419, 4.3, 0)).toBe(180000);
    expect(scaleSampleAmount(419, 750, 0)).toBe(31430000);
  });
});

describe('delete a month', () => {
  it('deletes only that month, first and last day inclusive, and undo restores the same ids', async () => {
    const [cat] = await repo.listCategories();
    const add = (date: string, extra = {}) =>
      repo.addTransaction({ amount: 1000, categoryId: cat!.id, date, ...extra });
    await add('2026-10-31');
    const first = await add('2026-11-01');
    await add('2026-11-15', { source: 'recurring', recurringId: 'r1' });
    const last = await add('2026-11-30');
    await add('2026-12-01');
    const rule = await repo.createRecurringRule({
      title: 'Rent',
      amount: 1000,
      categoryId: cat!.id,
      cycle: 'monthly',
      startDate: '2026-11-15',
    });
    const before = await db.transactions.toArray();

    const removed = await repo.deleteMonth('2026-11');
    expect(removed.map((t) => t.date).sort()).toEqual(['2026-11-01', '2026-11-15', '2026-11-30']);
    expect((await db.transactions.toArray()).map((t) => t.date).sort()).toEqual([
      '2026-10-31',
      '2026-12-01',
    ]);
    expect(await db.recurringRules.get(rule.id)).toEqual(rule);

    await repo.restoreTransactions(removed);
    const after = await db.transactions.toArray();
    expect(after.map((t) => t.id).sort()).toEqual(before.map((t) => t.id).sort());
    expect(await db.transactions.get(first.id)).toEqual(first);
    expect(await db.transactions.get(last.id)).toEqual(last);
  });
});

describe('transactions', () => {
  it('adds, deletes and restores', async () => {
    const [cat] = await repo.listCategories();
    const tx = await repo.addTransaction({ amount: 5000, categoryId: cat!.id, date: '2026-12-01' });
    expect(await repo.listTransactionsInMonth('2026-12')).toHaveLength(1);
    const removed = await repo.deleteTransaction(tx.id);
    expect(await db.transactions.count()).toBe(0);
    await repo.restoreTransaction(removed!);
    expect(await db.transactions.get(tx.id)).toEqual(tx);
  });

  it('rejects non positive amounts', async () => {
    await expect(
      repo.addTransaction({ amount: 0, categoryId: 'x', date: '2026-12-01' }),
    ).rejects.toThrow('INVALID_AMOUNT');
  });
});

describe('categories', () => {
  it('blocks deleting a used category and supports move then delete', async () => {
    const [a, b] = await repo.listCategories();
    await repo.addTransaction({ amount: 100, categoryId: a!.id, date: '2026-12-01' });
    await expect(repo.deleteCategory(a!.id)).rejects.toThrow('CATEGORY_IN_USE');
    await repo.moveAndDeleteCategory(a!.id, b!.id);
    const all = await db.transactions.toArray();
    expect(all[0]!.categoryId).toBe(b!.id);
    expect(await db.categories.get(a!.id)).toBeUndefined();
  });

  it('keeps at least one active category', async () => {
    const cats = await repo.listCategories();
    for (const c of cats.slice(1)) await repo.deleteCategory(c.id);
    await expect(repo.deleteCategory(cats[0]!.id)).rejects.toThrow('LAST_ACTIVE_CATEGORY');
    await expect(repo.updateCategory(cats[0]!.id, { archived: true })).rejects.toThrow(
      'LAST_ACTIVE_CATEGORY',
    );
  });

  it('reorders', async () => {
    const cats = await repo.listCategories();
    const ids = cats.map((c) => c.id).reverse();
    await repo.reorderCategories(ids);
    expect((await repo.listCategories()).map((c) => c.id)).toEqual(ids);
  });
});

describe('backup', () => {
  it('exports and imports (replace all)', async () => {
    const [cat] = await repo.listCategories();
    await repo.addTransaction({ amount: 1234, categoryId: cat!.id, date: '2026-12-01' });
    const backup = JSON.parse(JSON.stringify(await repo.exportBackup()));
    await repo.clearAllData();
    expect(await db.transactions.count()).toBe(0);
    await repo.importBackup(backup);
    expect(await db.transactions.count()).toBe(1);
    expect((await repo.listCategories())[0]!.id).toBe(cat!.id);
  });

  it('rejects invalid backups', async () => {
    await expect(repo.importBackup({ foo: 1 })).rejects.toThrow('INVALID_BACKUP');
  });
});
