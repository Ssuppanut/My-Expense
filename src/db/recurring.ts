import type { ExpenseDB } from './db';
import type { RecurringRule, Transaction } from './types';
import { buildTransaction } from './repo';
import { clampedDate, monthRange, monthsBetween, todayISO } from '@/lib/dates';

export const RECURRING_DONE_KEY = 'recurringDone';
export const LAST_RUN_KEY = 'lastRecurringRun';

export interface PlannedOccurrence {
  rule: RecurringRule;
  month: string;
  date: string;
}

export const occurrenceKey = (ruleId: string, month: string) => `${ruleId}:${month}`;

/**
 * Pure planner: every due occurrence (date <= today) for active rules from startMonth
 * up to today's month that has not been handled yet. Day 31 clamps to the month's last day.
 */
export function planRecurring(
  rules: RecurringRule[],
  today: string,
  isHandled: (ruleId: string, month: string) => boolean,
): PlannedOccurrence[] {
  const out: PlannedOccurrence[] = [];
  const thisMonth = today.slice(0, 7);
  for (const rule of rules) {
    if (!rule.active) continue;
    for (const month of monthsBetween(rule.startMonth, thisMonth)) {
      const date = clampedDate(month, rule.dayOfMonth);
      if (date > today) continue;
      if (isHandled(rule.id, month)) continue;
      out.push({ rule, month, date });
    }
  }
  return out;
}

let inFlight: Promise<Transaction[]> | null = null;

/**
 * Generate missing recurring transactions. Idempotent: an occurrence is created at most once
 * per recurringId + month. It is skipped when a transaction for that rule already exists in
 * the month, or when it was generated before (so a deleted occurrence is not re-created).
 */
export function runRecurring(db: ExpenseDB, now: Date = new Date()): Promise<Transaction[]> {
  if (inFlight) return inFlight;
  inFlight = db
    .transaction('rw', [db.recurringRules, db.transactions, db.meta], async () => {
      const today = todayISO(now);
      const rules = await db.recurringRules.toArray();
      const doneEntry = await db.meta.get(RECURRING_DONE_KEY);
      const done = new Set<string>(
        Array.isArray(doneEntry?.value) ? (doneEntry.value as string[]) : [],
      );

      const candidates = planRecurring(rules, today, (id, m) => done.has(occurrenceKey(id, m)));
      const created: Transaction[] = [];
      const stamp = now.toISOString();
      for (const occ of candidates) {
        const { start, end } = monthRange(occ.month);
        const existing = await db.transactions
          .where('[recurringId+date]')
          .between([occ.rule.id, start], [occ.rule.id, end], true, true)
          .count();
        done.add(occurrenceKey(occ.rule.id, occ.month));
        if (existing > 0) continue;
        created.push(
          buildTransaction(
            {
              amount: occ.rule.amount,
              categoryId: occ.rule.categoryId,
              date: occ.date,
              note: occ.rule.note,
              source: 'recurring',
              recurringId: occ.rule.id,
            },
            stamp,
          ),
        );
      }
      if (created.length) await db.transactions.bulkAdd(created);
      if (candidates.length) await db.meta.put({ key: RECURRING_DONE_KEY, value: [...done] });
      await db.meta.put({ key: LAST_RUN_KEY, value: stamp });
      return created;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
