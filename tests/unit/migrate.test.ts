import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { db, ExpenseDB } from '@/db/db';
import { importBackup, listRecurringRules } from '@/db/repo';
import { migrateCategory, v1StartDate } from '@/db/migrate';
import { DEFAULT_CATEGORY_DEFS } from '@/db/seed';
import { todayISO } from '@/lib/dates';
import { CURRENCY_KEY, getLocaleState, updateSettings } from '@/lib/settings';

const NAME = 'v1-fixture';
const stamp = '2026-06-01T08:00:00.000Z';

/** A realistic v1 database: Thai defaults, a renamed default, a custom category, notes, rules. */
function v1Fixture() {
  const categories = DEFAULT_CATEGORY_DEFS.map((d, i) => ({
    id: `cat-${d.systemKey}`,
    name: d.legacyThaiName,
    icon: d.icon,
    color: d.color,
    order: i,
    archived: false,
    createdAt: stamp,
  }));
  // The user renamed "อาหาร" to something else: it must stay custom.
  categories[0] = { ...categories[0]!, name: 'อาหารนอกบ้าน' };
  categories.push({
    id: 'cat-coffee',
    name: 'กาแฟ',
    icon: 'coffee',
    color: '#000000',
    order: 8,
    archived: false,
    createdAt: stamp,
  });
  // Same name as a default but a different icon: also stays custom.
  categories.push({
    id: 'cat-fake-bills',
    name: 'บิลและค่าบริการ',
    icon: 'coffee',
    color: '#111111',
    order: 9,
    archived: true,
    createdAt: stamp,
  });

  const tx = (id: string, date: string, extra: Record<string, unknown> = {}) => ({
    id,
    type: 'expense',
    amount: 12345,
    categoryId: 'cat-food',
    date,
    source: 'manual',
    createdAt: stamp,
    updatedAt: stamp,
    ...extra,
  });
  const transactions = [
    tx('t1', '2026-11-02', { note: 'ข้าวมันไก่' }),
    tx('t2', '2026-11-03'),
    tx('t3', '2026-10-31', { note: 'ค่าเช่า', source: 'recurring', recurringId: 'r-rent' }),
    tx('t4', '2026-11-30', { note: 'ค่าเช่า', source: 'recurring', recurringId: 'r-rent' }),
  ];

  const recurringRules = [
    // Day 31 starting in April (30 days): the start moves to May 31.
    {
      id: 'r-rent',
      amount: 850000,
      categoryId: 'cat-home',
      note: 'ค่าเช่า',
      dayOfMonth: 31,
      startMonth: '2026-04',
      active: true,
    },
    // Paused and never generated.
    {
      id: 'r-gym',
      amount: 99000,
      categoryId: 'cat-health',
      dayOfMonth: 5,
      startMonth: '2026-01',
      active: false,
    },
    // The user deleted its November transaction; the v1 log still says November was handled.
    {
      id: 'r-net',
      amount: 59900,
      categoryId: 'cat-bills',
      note: 'เน็ตบ้าน',
      dayOfMonth: 15,
      startMonth: '2026-09',
      active: true,
    },
  ];
  transactions.push(
    tx('t5', '2026-10-15', { note: 'เน็ตบ้าน', source: 'recurring', recurringId: 'r-net' }),
  );
  const meta = [
    { key: 'seeded', value: true },
    { key: 'saveOnCategoryTap', value: false },
    {
      key: 'recurringDone',
      value: ['r-rent:2026-10', 'r-rent:2026-11', 'r-net:2026-10', 'r-net:2026-11'],
    },
    { key: 'lastRecurringRun', value: stamp },
  ];
  return { categories, transactions, recurringRules, meta };
}

async function createV1Database() {
  const old = new Dexie(NAME);
  old.version(1).stores({
    categories: 'id, order, archived',
    transactions: 'id, date, categoryId, type, recurringId, [recurringId+date]',
    recurringRules: 'id, active',
    budgets: 'id, month, categoryId, [month+categoryId]',
    meta: 'key',
  });
  const f = v1Fixture();
  await old.table('categories').bulkAdd(f.categories);
  await old.table('transactions').bulkAdd(f.transactions);
  await old.table('recurringRules').bulkAdd(f.recurringRules);
  await old.table('meta').bulkAdd(f.meta);
  old.close();
}

beforeEach(() => {
  localStorage.clear();
  updateSettings({ currency: 'auto' });
  localStorage.removeItem(CURRENCY_KEY);
});

afterEach(async () => {
  await Dexie.delete(NAME);
  localStorage.clear();
  updateSettings({ currency: 'auto' });
  localStorage.removeItem(CURRENCY_KEY);
});

describe('Dexie v1 to v2 upgrade', () => {
  it('maps every record without losing data', async () => {
    await createV1Database();
    const upgraded = new ExpenseDB(NAME);
    await upgraded.open();
    expect(upgraded.verno).toBe(2);

    // Transactions: notes become titles, nothing else changes.
    const txs = await upgraded.transactions.orderBy('id').toArray();
    expect(txs).toHaveLength(5);
    expect(txs.find((t) => t.id === 't1')).toMatchObject({ title: 'ข้าวมันไก่', amount: 12345 });
    expect(txs.every((t) => !('note' in t))).toBe(true);
    expect(txs.find((t) => t.id === 't2')!.title).toBeUndefined();

    // Categories: untouched Thai defaults get a system key and lose the stored name.
    const cats = await upgraded.categories.orderBy('order').toArray();
    expect(cats).toHaveLength(10);
    const transport = cats.find((c) => c.id === 'cat-transport')!;
    expect(transport.systemKey).toBe('transport');
    expect('name' in transport).toBe(false);
    expect(cats.filter((c) => c.systemKey).map((c) => c.systemKey)).toEqual([
      'transport',
      'home',
      'shopping',
      'bills',
      'health',
      'entertainment',
      'other',
    ]);
    // Renamed default, custom and look-alike categories stay custom.
    expect(cats.find((c) => c.id === 'cat-food')).toMatchObject({ name: 'อาหารนอกบ้าน' });
    expect(cats.find((c) => c.id === 'cat-food')!.systemKey).toBeUndefined();
    expect(cats.find((c) => c.id === 'cat-coffee')).toMatchObject({ name: 'กาแฟ' });
    expect(cats.find((c) => c.id === 'cat-fake-bills')!.systemKey).toBeUndefined();

    // Rules: cycle, start date, status and generatedThrough.
    const rules = await upgraded.recurringRules.orderBy('id').toArray();
    const rent = rules.find((r) => r.id === 'r-rent')!;
    expect(rent).toMatchObject({
      title: 'ค่าเช่า',
      cycle: 'monthly',
      startDate: '2026-05-31',
      status: 'active',
      generatedThrough: '2026-11-30',
      amount: 850000,
      categoryId: 'cat-home',
    });
    expect('dayOfMonth' in rent || 'startMonth' in rent || 'active' in rent).toBe(false);
    expect(rules.find((r) => r.id === 'r-gym')).toMatchObject({
      title: '',
      startDate: '2026-01-05',
      status: 'paused',
      generatedThrough: todayISO(),
    });
    // A deleted occurrence that v1 already handled stays handled.
    expect(rules.find((r) => r.id === 'r-net')!.generatedThrough).toBe('2026-11-15');
    expect(await upgraded.recurringRules.where('status').equals('active').count()).toBe(2);

    // Meta: the v1 generator log is gone, other settings stay.
    const meta = await upgraded.meta.toArray();
    expect(meta.map((m) => m.key).sort()).toEqual(['saveOnCategoryTap', 'seeded']);

    // Existing amounts keep meaning baht; the language stays automatic.
    expect(localStorage.getItem(CURRENCY_KEY)).toBe('THB');
    expect(getLocaleState().settings.currency).toBe('THB');
    expect(getLocaleState().settings.language).toBe('auto');
    upgraded.close();
  });

  it('keeps an explicit currency the user already chose', async () => {
    updateSettings({ currency: 'EUR' });
    await createV1Database();
    const upgraded = new ExpenseDB(NAME);
    await upgraded.open();
    expect(localStorage.getItem(CURRENCY_KEY)).toBe('EUR');
    upgraded.close();
  });

  it('does not set a currency on a fresh install', async () => {
    const fresh = new ExpenseDB(NAME);
    await fresh.open();
    expect(await fresh.categories.count()).toBe(8);
    expect(localStorage.getItem(CURRENCY_KEY)).toBeNull();
    fresh.close();
  });
});

describe('v1 backup import', () => {
  it('runs a v1 backup through the same mapping', async () => {
    db.close();
    await db.delete();
    await db.open();
    const f = v1Fixture();
    await importBackup({
      app: 'my-expense',
      schemaVersion: 1,
      exportedAt: stamp,
      data: { ...f, budgets: [] },
    });
    expect((await db.transactions.get('t1'))!.title).toBe('ข้าวมันไก่');
    expect((await db.categories.get('cat-home'))!.systemKey).toBe('home');
    const rules = await listRecurringRules();
    expect(rules.find((r) => r.id === 'r-rent')).toMatchObject({
      cycle: 'monthly',
      startDate: '2026-05-31',
      generatedThrough: '2026-11-30',
    });
    expect(await db.meta.get('recurringDone')).toBeUndefined();
    expect(getLocaleState().currency).toBe('THB');
  });
});

describe('mapping helpers', () => {
  it('builds the start date and keeps the day of month', () => {
    expect(v1StartDate('2026-03', 15)).toBe('2026-03-15');
    expect(v1StartDate('2026-02', 30)).toBe('2026-03-30');
    expect(v1StartDate('2026-01', 31)).toBe('2026-01-31');
  });
  it('leaves v2 categories alone', () => {
    const c = { id: 'x', systemKey: 'food' as const, icon: 'utensils', color: '#000000' };
    const full = { ...c, order: 0, archived: false, createdAt: stamp };
    expect(migrateCategory(full)).toBe(full);
  });
});
