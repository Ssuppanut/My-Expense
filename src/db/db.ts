import Dexie, { type EntityTable } from 'dexie';
import type { Budget, Category, MetaEntry, RecurringRule, Transaction } from './types';
import { defaultCategories } from './seed';

export const SCHEMA_VERSION = 1;

export class ExpenseDB extends Dexie {
  categories!: EntityTable<Category, 'id'>;
  transactions!: EntityTable<Transaction, 'id'>;
  recurringRules!: EntityTable<RecurringRule, 'id'>;
  budgets!: EntityTable<Budget, 'id'>;
  meta!: EntityTable<MetaEntry, 'key'>;

  constructor(name = 'my-expense') {
    super(name);
    this.version(SCHEMA_VERSION).stores({
      categories: 'id, order, archived',
      transactions: 'id, date, categoryId, type, recurringId, [recurringId+date]',
      recurringRules: 'id, active',
      budgets: 'id, month, categoryId, [month+categoryId]',
      meta: 'key',
    });
    // Seed default categories exactly once, when the database is first created.
    this.on('populate', (tx) => {
      void tx.table('categories').bulkAdd(defaultCategories());
      void tx.table('meta').put({ key: 'seeded', value: true });
    });
  }
}

export const db = new ExpenseDB();
