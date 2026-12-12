/**
 * CSV parse and serialize for transactions. Columns: date,amount,title,category.
 * Language independent: English headers, dot decimal amounts, no currency symbols.
 *
 * With bills, five more columns follow: bill,cycle,end,status,through. A row with a `cycle` is a
 * bill itself (`date` is its first billing date); an expense row with a `bill` value was
 * recorded by that bill.
 */
import type { Category, RecurringCycle, RecurringRule, Transaction } from '@/db/types';
import { parseAmount, amountToDecimal } from './money';
import { categoryLabel, categoryLookupKeys } from './categories';
import { isValidISODate } from './dates';

export const CSV_HEADER = ['date', 'amount', 'title', 'category'] as const;
export const CSV_BILL_HEADER = ['bill', 'cycle', 'end', 'status', 'through'] as const;

function escapeCell(v: string): string {
  return /[",\r\n]/.test(v) || /^\s|\s$/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** RFC 4180 style serialization. Amounts are plain dot decimals, for example 1234.50. */
export function serializeTransactionsCSV(
  txs: Transaction[],
  categories: Map<string, Category> | Category[],
  bills: RecurringRule[] = [],
): string {
  const map =
    categories instanceof Map ? categories : new Map(categories.map((c) => [c.id, c] as const));
  const sorted = [...txs].sort(
    (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
  );
  const billIds = new Set(bills.map((b) => b.id));
  const withBills = bills.length > 0;
  const rows: string[][] = [[...CSV_HEADER, ...(withBills ? CSV_BILL_HEADER : [])]];
  for (const t of sorted) {
    const row = [
      t.date,
      amountToDecimal(t.amount),
      t.title ?? '',
      categoryOrEmpty(map.get(t.categoryId)),
    ];
    if (withBills) {
      const bill = t.recurringId && billIds.has(t.recurringId) ? t.recurringId : '';
      row.push(bill, '', '', '', '');
    }
    rows.push(row);
  }
  for (const b of bills) {
    rows.push([
      b.startDate,
      amountToDecimal(b.amount),
      b.title,
      categoryOrEmpty(map.get(b.categoryId)),
      b.id,
      b.cycle,
      b.endDate ?? '',
      b.status,
      b.generatedThrough,
    ]);
  }
  return rows.map((r) => r.map(escapeCell).join(',')).join('\r\n') + '\r\n';
}

function categoryOrEmpty(c: Category | undefined): string {
  return c ? categoryLabel(c) : '';
}

/** Parse CSV text into rows of cells. Handles quotes, escaped quotes, CRLF and a BOM. */
export function parseCSV(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!;
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export interface CsvRow {
  line: number;
  date: string;
  amount: number;
  category: string;
  title?: string;
  /** reference of the bill that recorded this expense */
  bill?: string;
}

export interface CsvBill {
  line: number;
  ref: string;
  /** first billing date */
  date: string;
  amount: number;
  category: string;
  title: string;
  cycle: RecurringCycle;
  endDate?: string;
  status: 'active' | 'paused';
  /** billing dates up to this day are already handled */
  through?: string;
}

export interface CsvParseResult {
  rows: CsvRow[];
  bills: CsvBill[];
  errors: { line: number; reason: string }[];
  /** category names that do not exist yet, in first seen order */
  newCategories: string[];
}

const normalize = (s: string) => s.trim().toLocaleLowerCase();

/** Parse and validate a transactions CSV against existing categories. */
export function parseTransactionsCSV(text: string, categories: Category[]): CsvParseResult {
  const table = parseCSV(text);
  const result: CsvParseResult = { rows: [], bills: [], errors: [], newCategories: [] };
  if (table.length === 0) return result;

  const header = table[0]!.map(normalize);
  const hasHeader = header.includes('date') && header.includes('amount');
  const idx = hasHeader
    ? {
        date: header.indexOf('date'),
        amount: header.indexOf('amount'),
        category: header.indexOf('category'),
        // v1 files call the item name "note".
        title: header.includes('title') ? header.indexOf('title') : header.indexOf('note'),
      }
    : { date: 0, amount: 1, title: 2, category: 3 };
  const column = (name: string) => (hasHeader ? header.indexOf(name) : -1);
  const billIdx = {
    bill: column('bill'),
    cycle: column('cycle'),
    end: column('end'),
    status: column('status'),
    through: column('through'),
  };

  const known = new Set(categories.flatMap(categoryLookupKeys));
  const seenNew = new Set<string>();

  table.slice(hasHeader ? 1 : 0).forEach((cells, i) => {
    const line = i + (hasHeader ? 2 : 1);
    const date = (cells[idx.date] ?? '').trim();
    const amount = parseAmount(cells[idx.amount] ?? '');
    const category = (idx.category >= 0 ? (cells[idx.category] ?? '') : '').trim();
    const title = idx.title >= 0 ? (cells[idx.title] ?? '').trim() : '';
    const extra = (i: number) => (i >= 0 ? (cells[i] ?? '').trim() : '');
    const bill = extra(billIdx.bill);
    const cycle = extra(billIdx.cycle).toLowerCase();
    const end = extra(billIdx.end);
    const through = extra(billIdx.through);
    if (cycle) {
      if (cycle !== 'monthly' && cycle !== 'yearly') {
        return result.errors.push({ line, reason: 'cycle' });
      }
      if ((end && !isValidISODate(end)) || (through && !isValidISODate(through))) {
        return result.errors.push({ line, reason: 'date' });
      }
    }
    if (!isValidISODate(date)) return result.errors.push({ line, reason: 'date' });
    if (amount === null || amount <= 0) return result.errors.push({ line, reason: 'amount' });
    if (!category) return result.errors.push({ line, reason: 'category' });
    const key = normalize(category);
    if (!known.has(key) && !seenNew.has(key)) {
      seenNew.add(key);
      result.newCategories.push(category);
    }
    if (cycle === 'monthly' || cycle === 'yearly') {
      result.bills.push({
        line,
        ref: bill || `line-${line}`,
        date,
        amount,
        category,
        title,
        cycle,
        status: extra(billIdx.status).toLowerCase() === 'paused' ? 'paused' : 'active',
        ...(end ? { endDate: end } : {}),
        ...(through ? { through } : {}),
      });
      return;
    }
    result.rows.push({
      line,
      date,
      amount,
      category,
      ...(title ? { title } : {}),
      ...(bill ? { bill } : {}),
    });
  });
  return result;
}

export { normalize as normalizeCategoryName };
