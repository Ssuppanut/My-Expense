/**
 * Mapping from the v1 data shape to v2. Pure functions, shared by the Dexie upgrade and by
 * importing a v1 backup, so both paths give the same result.
 */
import type { Category, MetaEntry, RecurringRule, Transaction } from './types';
import { DEFAULT_CATEGORY_DEFS } from './seed';
import { clampedDate, daysInMonth, addMonths } from '@/lib/dates';

/** v1 records, typed loosely because they come from old storage or old backup files. */
export interface V1Category extends Omit<Category, 'name' | 'systemKey'> {
  name: string;
}
export interface V1Transaction extends Omit<Transaction, 'title'> {
  note?: string;
}
export interface V1RecurringRule {
  id: string;
  amount: number;
  categoryId: string;
  note?: string;
  dayOfMonth: number;
  startMonth: string;
  active: boolean;
}

export interface V1Data {
  categories: V1Category[];
  transactions: V1Transaction[];
  recurringRules: V1RecurringRule[];
  meta: MetaEntry[];
}

export interface V2Data {
  categories: Category[];
  transactions: Transaction[];
  recurringRules: RecurringRule[];
  meta: MetaEntry[];
}

/** Meta keys of the v1 recurring generator, replaced by RecurringRule.generatedThrough. */
export const V1_RECURRING_DONE_KEY = 'recurringDone';
export const V1_LAST_RUN_KEY = 'lastRecurringRun';

export function migrateTransaction(t: V1Transaction | Transaction): Transaction {
  const { note, ...rest } = t as V1Transaction & { title?: string };
  const title = rest.title ?? note;
  return { ...rest, ...(title ? { title } : {}) } as Transaction;
}

/** A category that still has its old Thai default name and icon becomes a localized default. */
export function migrateCategory(c: V1Category | Category): Category {
  if ((c as Category).systemKey || !c.name) return c as Category;
  const def = DEFAULT_CATEGORY_DEFS.find((d) => d.legacyThaiName === c.name && d.icon === c.icon);
  if (!def) return c as Category;
  const { name: _name, ...rest } = c;
  void _name;
  return { ...rest, systemKey: def.systemKey };
}

/**
 * v1 rules stored a day of month (1 to 31) and a start month. v2 keeps the day in the start
 * date, so a day that does not exist in the start month (31 in April) would be lost by
 * clamping. In that case the start moves to the first month that has the day.
 */
export function v1StartDate(startMonth: string, dayOfMonth: number): string {
  for (let i = 0; i < 12; i++) {
    const month = addMonths(startMonth, i);
    if (daysInMonth(month) >= dayOfMonth) return clampedDate(month, dayOfMonth);
  }
  return clampedDate(startMonth, dayOfMonth);
}

/** Latest occurrence date the v1 generator recorded as handled for each rule. */
function handledByV1(meta: MetaEntry[], rules: V1RecurringRule[]): Map<string, string> {
  const out = new Map<string, string>();
  const done = meta.find((m) => m.key === V1_RECURRING_DONE_KEY)?.value;
  if (!Array.isArray(done)) return out;
  const byId = new Map(rules.map((r) => [r.id, r]));
  for (const key of done) {
    if (typeof key !== 'string') continue;
    const [id, month] = key.split(':');
    const rule = id && byId.get(id);
    if (!rule || !month) continue;
    const date = clampedDate(month, rule.dayOfMonth);
    if (date > (out.get(id) ?? '')) out.set(id, date);
  }
  return out;
}

export function migrateRule(
  r: V1RecurringRule,
  latestHandled: string | undefined,
  today: string,
  stamp: string,
): RecurringRule {
  return {
    id: r.id,
    title: r.note?.trim() ?? '',
    amount: r.amount,
    categoryId: r.categoryId,
    cycle: 'monthly',
    startDate: v1StartDate(r.startMonth, r.dayOfMonth),
    status: r.active ? 'active' : 'paused',
    // The v1 generator already handled everything up to its latest occurrence.
    generatedThrough: latestHandled ?? today,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

const isV1Rule = (r: unknown): r is V1RecurringRule =>
  !!r && typeof r === 'object' && 'dayOfMonth' in r && !('cycle' in r);

/** Map a complete v1 data set to v2. Records already in the v2 shape pass through unchanged. */
export function migrateV1Data(data: V1Data, today: string, stamp: string): V2Data {
  const transactions = data.transactions.map(migrateTransaction);
  const v1Rules = data.recurringRules.filter(isV1Rule);
  const latest = handledByV1(data.meta, v1Rules);
  for (const t of transactions) {
    if (t.recurringId && t.date > (latest.get(t.recurringId) ?? '')) {
      latest.set(t.recurringId, t.date);
    }
  }
  const recurringRules = data.recurringRules.map((r) =>
    isV1Rule(r) ? migrateRule(r, latest.get(r.id), today, stamp) : (r as unknown as RecurringRule),
  );
  return {
    categories: data.categories.map(migrateCategory),
    transactions,
    recurringRules,
    meta: data.meta.filter((m) => m.key !== V1_RECURRING_DONE_KEY && m.key !== V1_LAST_RUN_KEY),
  };
}
