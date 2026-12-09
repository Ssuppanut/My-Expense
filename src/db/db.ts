import Dexie, { type EntityTable } from 'dexie';
import type { Budget, Category, MetaEntry, RecurringRule, Transaction } from './types';
import { defaultCategories } from './seed';
import { migrateV1Data, type V1Data } from './migrate';
import { todayISO } from '@/lib/dates';
import { ensureCurrencySet } from '@/lib/settings';

export const SCHEMA_VERSION = 2;

export class ExpenseDB extends Dexie {
  categories!: EntityTable<Category, 'id'>;
  transactions!: EntityTable<Transaction, 'id'>;
  recurringRules!: EntityTable<RecurringRule, 'id'>;
  budgets!: EntityTable<Budget, 'id'>;
  meta!: EntityTable<MetaEntry, 'key'>;

  constructor(name = 'my-expense') {
    super(name);
    this.version(1).stores({
      categories: 'id, order, archived',
      transactions: 'id, date, categoryId, type, recurringId, [recurringId+date]',
      recurringRules: 'id, active',
      budgets: 'id, month, categoryId, [month+categoryId]',
      meta: 'key',
    });
    // v2: item titles, localized default categories, subscriptions with cycles.
    // One non-destructive upgrade that rewrites records in place.
    this.version(2)
      .stores({ recurringRules: 'id, status' })
      .upgrade(async (tx) => {
        const v1: V1Data = {
          categories: await tx.table('categories').toArray(),
          transactions: await tx.table('transactions').toArray(),
          recurringRules: await tx.table('recurringRules').toArray(),
          meta: await tx.table('meta').toArray(),
        };
        const v2 = migrateV1Data(v1, todayISO(), new Date().toISOString());
        await tx.table('categories').bulkPut(v2.categories);
        await tx.table('transactions').bulkPut(v2.transactions);
        await tx.table('recurringRules').bulkPut(v2.recurringRules);
        await tx.table('meta').clear();
        await tx.table('meta').bulkPut(v2.meta);
        // Every amount stored by v1 is in baht: keep that meaning.
        ensureCurrencySet('THB');
      });
    // Seed default categories exactly once, when the database is first created.
    this.on('populate', (tx) => {
      void tx.table('categories').bulkAdd(defaultCategories());
      void tx.table('meta').put({ key: 'seeded', value: true });
    });
  }
}

export const db = new ExpenseDB();
