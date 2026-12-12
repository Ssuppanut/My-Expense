import type { ExpenseDB } from './db';
import type { Transaction } from './types';
import { buildTransaction } from './repo';
import { todayISO } from '@/lib/dates';
import { dueOccurrences, periodKey } from '@/lib/subscriptions';

let inFlight: Promise<Transaction[]> | null = null;

/**
 * Create the transactions of every active subscription for each billing date after its
 * `generatedThrough` and up to today (or its end date), then move `generatedThrough` forward.
 * It only ever moves forward, so running twice never duplicates and a transaction the user
 * deleted is never re-created. Runs in one Dexie transaction.
 */
export function runSubscriptions(db: ExpenseDB, now: Date = new Date()): Promise<Transaction[]> {
  if (inFlight) return inFlight;
  inFlight = db
    .transaction('rw', [db.recurringRules, db.transactions], async () => {
      const today = todayISO(now);
      const stamp = now.toISOString();
      const created: Transaction[] = [];
      const rules = await db.recurringRules.where('status').equals('active').toArray();
      for (const rule of rules) {
        let dates = dueOccurrences(rule, today);
        if (dates.length) {
          // Skip periods that already have a charge (changed billing day, imported history).
          const charged = new Set(
            (await db.transactions.where('recurringId').equals(rule.id).toArray()).map((t) =>
              periodKey(t.date, rule.cycle),
            ),
          );
          dates = dates.filter((d) => !charged.has(periodKey(d, rule.cycle)));
        }
        for (const date of dates) {
          created.push(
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
        }
        const through = rule.endDate && rule.endDate < today ? rule.endDate : today;
        if (through > rule.generatedThrough) {
          await db.recurringRules.update(rule.id, { generatedThrough: through });
        }
      }
      if (created.length) await db.transactions.bulkAdd(created);
      return created;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
