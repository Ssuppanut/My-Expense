export type ID = string;

export type SystemKey =
  'food' | 'transport' | 'home' | 'shopping' | 'bills' | 'health' | 'entertainment' | 'other';

export interface Category {
  id: ID;
  /** user-chosen name; when unset the name comes from `systemKey` in the active language */
  name?: string;
  /** set for the built-in default categories */
  systemKey?: SystemKey;
  /** lucide icon name in kebab case, for example "shopping-bag" */
  icon: string;
  /** hex color */
  color: string;
  order: number;
  /** archived categories hide from pickers but keep history */
  archived: boolean;
  createdAt: string;
}

export type TransactionType = 'expense' | 'income';
export type TransactionSource = 'manual' | 'recurring' | 'import';

export interface Transaction {
  id: ID;
  /** v1 UI records 'expense' only; field reserved */
  type: TransactionType;
  /** satang, positive integer */
  amount: number;
  categoryId: ID;
  /** 'YYYY-MM-DD' */
  date: string;
  /** item name, optional; lists fall back to the category name */
  title?: string;
  source: TransactionSource;
  recurringId?: ID;
  createdAt: string;
  updatedAt: string;
}

export type RecurringCycle = 'monthly' | 'yearly';
export type RecurringStatus = 'active' | 'paused';

/** A subscription or other bill that repeats. */
export interface RecurringRule {
  id: ID;
  /** may be empty; lists fall back to the category name */
  title: string;
  /** hundredths */
  amount: number;
  categoryId: ID;
  cycle: RecurringCycle;
  /** 'YYYY-MM-DD', first billing date; day of month (and month for yearly) come from here */
  startDate: string;
  /** 'YYYY-MM-DD', last possible billing date, inclusive */
  endDate?: string;
  status: RecurringStatus;
  /** 'YYYY-MM-DD', occurrences up to and including this date are already handled */
  generatedThrough: string;
  createdAt: string;
  updatedAt: string;
}

/** Created for Phase 2 (Budgeting). No UI in v1. */
export interface Budget {
  id: ID;
  month: string;
  /** undefined = overall budget */
  categoryId?: ID;
  amount: number;
}

export interface MetaEntry {
  key: string;
  value: unknown;
}
