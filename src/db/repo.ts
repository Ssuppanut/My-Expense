import { db, SCHEMA_VERSION } from './db';
import {
  defaultCategories,
  generateSampleData,
  generateSampleRules,
  type SampleBillKey,
} from './seed';
import type {
  Budget,
  Category,
  ID,
  MetaEntry,
  RecurringRule,
  SystemKey,
  Transaction,
} from './types';
import { newId } from '@/lib/id';
import { monthRange, todayISO } from '@/lib/dates';
import {
  initialGeneratedThrough,
  missingOccurrences,
  resumedGeneratedThrough,
} from '@/lib/subscriptions';
import { runSubscriptions } from './subscriptions';
import { migrateV1Data, type V1Data } from './migrate';
import { normalizeCategoryName, type CsvRow } from '@/lib/csv';
import { categoryLookupKeys } from '@/lib/categories';
import { i18n } from '@/i18n';
import { getLocaleState, updateSettings } from '@/lib/settings';
import {
  currencyDecimals,
  isCurrencyCode,
  SAMPLE_FACTOR_FROM_THB,
  type CurrencyCode,
} from '@/lib/locale';
import { CATEGORY_COLORS_FOR_IMPORT } from './importColors';

const nowISO = () => new Date().toISOString();

/* ---------- Categories ---------- */

export async function listCategories(includeArchived = true): Promise<Category[]> {
  const all = await db.categories.orderBy('order').toArray();
  return includeArchived ? all : all.filter((c) => !c.archived);
}

export async function addCategory(
  input: Pick<Category, 'name' | 'icon' | 'color'>,
): Promise<Category> {
  const last = await db.categories.orderBy('order').last();
  const cat: Category = {
    ...input,
    id: newId(),
    order: (last?.order ?? -1) + 1,
    archived: false,
    createdAt: nowISO(),
  };
  await db.categories.add(cat);
  return cat;
}

export async function updateCategory(
  id: ID,
  patch: Partial<Pick<Category, 'name' | 'icon' | 'color' | 'archived'>>,
): Promise<void> {
  if (patch.archived) await assertAnotherActive(id);
  await db.categories.update(id, patch);
}

export async function reorderCategories(ids: ID[]): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    await Promise.all(ids.map((id, order) => db.categories.update(id, { order })));
  });
}

export async function categoryUsageCount(id: ID): Promise<number> {
  const [tx, rules] = await Promise.all([
    db.transactions.where('categoryId').equals(id).count(),
    db.recurringRules.filter((r) => r.categoryId === id).count(),
  ]);
  return tx + rules;
}

async function assertAnotherActive(id: ID): Promise<void> {
  const others = await db.categories.filter((c) => !c.archived && c.id !== id).count();
  if (others === 0) throw new Error('LAST_ACTIVE_CATEGORY');
}

/** Delete an unused category. Throws if it is in use or is the last active one. */
export async function deleteCategory(id: ID): Promise<void> {
  await assertAnotherActive(id);
  if ((await categoryUsageCount(id)) > 0) throw new Error('CATEGORY_IN_USE');
  await db.categories.delete(id);
}

/** Move all transactions and recurring rules to another category, then delete. */
export async function moveAndDeleteCategory(id: ID, targetId: ID): Promise<void> {
  if (id === targetId) throw new Error('SAME_CATEGORY');
  await assertAnotherActive(id);
  await db.transaction('rw', [db.transactions, db.recurringRules, db.categories], async () => {
    const updatedAt = nowISO();
    await db.transactions
      .where('categoryId')
      .equals(id)
      .modify({ categoryId: targetId, updatedAt });
    await db.recurringRules.filter((r) => r.categoryId === id).modify({ categoryId: targetId });
    await db.categories.delete(id);
  });
}

/* ---------- Transactions ---------- */

export type NewTransaction = Pick<Transaction, 'amount' | 'categoryId' | 'date'> &
  Partial<Pick<Transaction, 'title' | 'source' | 'recurringId' | 'type'>>;

export function buildTransaction(input: NewTransaction, now = nowISO()): Transaction {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) throw new Error('INVALID_AMOUNT');
  const title = input.title?.trim();
  return {
    id: newId(),
    type: input.type ?? 'expense',
    amount: input.amount,
    categoryId: input.categoryId,
    date: input.date,
    ...(title ? { title } : {}),
    source: input.source ?? 'manual',
    ...(input.recurringId ? { recurringId: input.recurringId } : {}),
    createdAt: now,
    updatedAt: now,
  };
}

export async function addTransaction(input: NewTransaction): Promise<Transaction> {
  const tx = buildTransaction(input);
  await db.transactions.add(tx);
  return tx;
}

export async function updateTransaction(
  id: ID,
  patch: Partial<Pick<Transaction, 'amount' | 'categoryId' | 'date' | 'title'>>,
): Promise<void> {
  const changes: Partial<Transaction> = { ...patch, updatedAt: nowISO() };
  if (patch.title !== undefined) {
    const title = patch.title.trim();
    changes.title = title || undefined;
  }
  await db.transactions.update(id, changes);
}

/** Delete and return the removed record so it can be restored (Undo). */
export async function deleteTransaction(id: ID): Promise<Transaction | undefined> {
  const tx = await db.transactions.get(id);
  if (tx) await db.transactions.delete(id);
  return tx;
}

export async function restoreTransaction(tx: Transaction): Promise<void> {
  await db.transactions.put(tx);
}

export async function listTransactionsInMonth(month: string): Promise<Transaction[]> {
  const { start, end } = monthRange(month);
  return db.transactions.where('date').between(start, end, true, true).toArray();
}

/**
 * Delete every transaction dated in `month` (first and last day inclusive), recorded bill
 * charges included, in one Dexie transaction. Bill rules are not touched; the generator only
 * moves forward, so a deleted charge is not re-created. Returns the deleted rows for Undo.
 */
export async function deleteMonth(month: string): Promise<Transaction[]> {
  const { start, end } = monthRange(month);
  return db.transaction('rw', db.transactions, async () => {
    const rows = await db.transactions.where('date').between(start, end, true, true).toArray();
    await db.transactions.bulkDelete(rows.map((r) => r.id));
    return rows;
  });
}

/** Put back rows removed by deleteMonth, with the same ids. */
export async function restoreTransactions(rows: Transaction[]): Promise<void> {
  await db.transactions.bulkPut(rows);
}

/* ---------- Subscriptions (recurring rules) ---------- */

export async function listRecurringRules(): Promise<RecurringRule[]> {
  return db.recurringRules.toArray();
}

export type RuleInput = Pick<
  RecurringRule,
  'title' | 'amount' | 'categoryId' | 'cycle' | 'startDate' | 'endDate'
>;

/**
 * Create a subscription. Every billing date from the start date is recorded on the next
 * generator run, so a start date in the past means the charges since then exist.
 */
export async function createRecurringRule(
  input: RuleInput,
  now: Date = new Date(),
): Promise<RecurringRule> {
  const stamp = now.toISOString();
  const rule: RecurringRule = {
    ...cleanRuleInput(input),
    id: newId(),
    status: 'active',
    generatedThrough: initialGeneratedThrough(input.startDate),
    createdAt: stamp,
    updatedAt: stamp,
  };
  await db.recurringRules.add(rule);
  return rule;
}

async function missingFor(rule: RecurringRule, today: string, before?: string) {
  const existing = await db.transactions.where('recurringId').equals(rule.id).toArray();
  const dates = missingOccurrences(rule, existing, today);
  return before ? dates.filter((d) => d < before) : dates;
}

/** How many past charges "Fill in past charges" would create. */
export async function countMissingCharges(id: ID, now: Date = new Date()): Promise<number> {
  const rule = await db.recurringRules.get(id);
  return rule ? (await missingFor(rule, todayISO(now))).length : 0;
}

/**
 * Record every billing date from the start date up to today (or the end date) that has no
 * transaction yet. Never duplicates a recurringId and date. With `before`, only dates before it
 * are filled (used after moving the start date earlier). Runs in one Dexie transaction.
 */
export async function fillMissingCharges(
  id: ID,
  opts: { before?: string } = {},
  now: Date = new Date(),
): Promise<Transaction[]> {
  return db.transaction('rw', [db.recurringRules, db.transactions], async () => {
    const rule = await db.recurringRules.get(id);
    if (!rule) return [];
    const today = todayISO(now);
    const stamp = now.toISOString();
    const created = (await missingFor(rule, today, opts.before)).map((date) =>
      buildTransaction(
        {
          amount: rule.amount,
          categoryId: rule.categoryId,
          date,
          title: rule.title,
          source: 'recurring',
          recurringId: rule.id,
        },
        stamp,
      ),
    );
    if (created.length) await db.transactions.bulkAdd(created);
    // The generator must not record these dates again later (for example after a resume).
    const last = created.at(-1)?.date;
    if (last && last > rule.generatedThrough) {
      await db.recurringRules.update(id, { generatedThrough: last });
    }
    return created;
  });
}

/** Edit a subscription. Only future billing dates change; recorded transactions stay. */
export async function updateRecurringRule(id: ID, input: RuleInput): Promise<void> {
  const clean = cleanRuleInput(input);
  await db.recurringRules.update(id, {
    ...clean,
    endDate: clean.endDate,
    updatedAt: nowISO(),
  });
}

function cleanRuleInput(input: RuleInput): RuleInput {
  const { endDate, ...rest } = input;
  return { ...rest, title: input.title.trim(), ...(endDate ? { endDate } : {}) };
}

export async function pauseRecurringRule(id: ID): Promise<void> {
  await db.recurringRules.update(id, { status: 'paused', updatedAt: nowISO() });
}

/** Resume without back-filling the billing dates missed while paused. */
export async function resumeRecurringRule(id: ID, now: Date = new Date()): Promise<void> {
  await db.transaction('rw', db.recurringRules, async () => {
    const rule = await db.recurringRules.get(id);
    if (!rule) return;
    await db.recurringRules.update(id, {
      status: 'active',
      generatedThrough: resumedGeneratedThrough(rule.generatedThrough, todayISO(now)),
      updatedAt: now.toISOString(),
    });
  });
}

/** Set the end date to today: today's bill (if any) is still recorded, nothing after it. */
export async function endRecurringRuleToday(id: ID, now: Date = new Date()): Promise<void> {
  await db.recurringRules.update(id, { endDate: todayISO(now), updatedAt: now.toISOString() });
}

/** Delete a subscription. Transactions it already recorded are kept. */
export async function deleteRecurringRule(id: ID): Promise<RecurringRule | undefined> {
  const rule = await db.recurringRules.get(id);
  await db.recurringRules.delete(id);
  return rule;
}

export async function restoreRecurringRule(rule: RecurringRule): Promise<void> {
  await db.recurringRules.put(rule);
}

/* ---------- Meta and settings ---------- */

export async function getMeta<T>(key: string): Promise<T | undefined> {
  const entry = await db.meta.get(key);
  return entry?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}

/* ---------- Sample data, backup, clear ---------- */

export async function isDatabaseEmpty(): Promise<boolean> {
  return (await db.transactions.count()) === 0 && (await db.recurringRules.count()) === 0;
}

export async function loadSampleData(now: Date = new Date()): Promise<number> {
  const cats = await listCategories(false);
  const { currency } = getLocaleState();
  const tx = generateSampleData(cats, now, 42, {
    titles: i18n.t('sample', { returnObjects: true }) as Record<SystemKey, string[]>,
    factor: SAMPLE_FACTOR_FROM_THB[currency],
    decimals: currencyDecimals(currency),
  });
  const rules = generateSampleRules(cats, now, {
    names: i18n.t('sampleBills', { returnObjects: true }) as Record<SampleBillKey, string>,
    factor: SAMPLE_FACTOR_FROM_THB[currency],
    decimals: currencyDecimals(currency),
  });
  await db.transaction('rw', [db.transactions, db.recurringRules], async () => {
    await db.transactions.bulkAdd(tx);
    await db.recurringRules.bulkAdd(rules);
  });
  // Sample bills start in the past: let the generator record their past charges.
  const charges = await runSubscriptions(db, now);
  return tx.length + charges.length;
}

export interface Backup {
  app: 'my-expense';
  schemaVersion: number;
  exportedAt: string;
  /** display currency at export time; v1 backups have none and hold THB amounts */
  currency?: CurrencyCode;
  data: {
    categories: Category[];
    transactions: Transaction[];
    recurringRules: RecurringRule[];
    budgets: Budget[];
    meta: MetaEntry[];
  };
}

export async function exportBackup(): Promise<Backup> {
  const [categories, transactions, recurringRules, budgets, meta] = await Promise.all([
    db.categories.toArray(),
    db.transactions.toArray(),
    db.recurringRules.toArray(),
    db.budgets.toArray(),
    db.meta.toArray(),
  ]);
  return {
    app: 'my-expense',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: nowISO(),
    currency: getLocaleState().currency,
    data: { categories, transactions, recurringRules, budgets, meta },
  };
}

export function validateBackup(value: unknown): Backup {
  const b = value as Partial<Backup> | null;
  if (!b || b.app !== 'my-expense' || typeof b.schemaVersion !== 'number' || !b.data) {
    throw new Error('INVALID_BACKUP');
  }
  if (b.schemaVersion > SCHEMA_VERSION) throw new Error('NEWER_BACKUP');
  const d = b.data;
  if (!Array.isArray(d.categories) || !Array.isArray(d.transactions)) {
    throw new Error('INVALID_BACKUP');
  }
  if (!d.categories.some((c) => !c.archived)) throw new Error('INVALID_BACKUP');
  const data = {
    categories: d.categories,
    transactions: d.transactions,
    recurringRules: d.recurringRules ?? [],
    budgets: d.budgets ?? [],
    meta: d.meta ?? [],
  };
  // v1 backups go through the same mapping as the database upgrade.
  const migrated =
    b.schemaVersion < 2 ? migrateV1Data(data as unknown as V1Data, todayISO(), nowISO()) : data;
  return {
    app: 'my-expense',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: b.exportedAt ?? nowISO(),
    // Backups made before currencies existed always hold THB amounts.
    currency: isCurrencyCode(b.currency) ? b.currency : 'THB',
    data: { ...migrated, budgets: data.budgets },
  };
}

/** Replace all data with the backup contents. */
export async function importBackup(raw: unknown): Promise<void> {
  const backup = validateBackup(raw);
  const tables = [db.categories, db.transactions, db.recurringRules, db.budgets, db.meta];
  await db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((t) => t.clear()));
    const d = backup.data;
    await db.categories.bulkAdd(d.categories);
    await db.transactions.bulkAdd(d.transactions);
    await db.recurringRules.bulkAdd(d.recurringRules);
    await db.budgets.bulkAdd(d.budgets);
    await db.meta.bulkPut(d.meta);
  });
  if (backup.currency) updateSettings({ currency: backup.currency });
}

/** Remove everything and re-create the default categories. */
export async function clearAllData(): Promise<void> {
  const tables = [db.categories, db.transactions, db.recurringRules, db.budgets, db.meta];
  await db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((t) => t.clear()));
    await db.categories.bulkAdd(defaultCategories());
    await db.meta.put({ key: 'seeded', value: true });
  });
}

/* ---------- CSV ---------- */

/**
 * Import parsed CSV rows. Unknown categories are created automatically.
 * Rows are marked source 'import'. Returns the number of transactions added.
 */
export async function importCsvRows(rows: CsvRow[]): Promise<number> {
  return db.transaction('rw', [db.categories, db.transactions], async () => {
    const cats = await db.categories.orderBy('order').toArray();
    const byName = new Map(
      cats.flatMap((c) => categoryLookupKeys(c).map((k) => [k, c.id] as const)),
    );
    let order = (cats[cats.length - 1]?.order ?? -1) + 1;
    const createdAt = nowISO();
    const txs: Transaction[] = [];
    for (const r of rows) {
      const key = normalizeCategoryName(r.category);
      let id = byName.get(key);
      if (!id) {
        id = newId();
        await db.categories.add({
          id,
          name: r.category.trim(),
          icon: 'ellipsis',
          color: CATEGORY_COLORS_FOR_IMPORT[order % CATEGORY_COLORS_FOR_IMPORT.length]!,
          order: order++,
          archived: false,
          createdAt,
        });
        byName.set(key, id);
      }
      txs.push(
        buildTransaction(
          { amount: r.amount, categoryId: id, date: r.date, title: r.title, source: 'import' },
          createdAt,
        ),
      );
    }
    await db.transactions.bulkAdd(txs);
    return txs.length;
  });
}
