import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import { addTransaction, importCsvRows, listCategories } from '@/db/repo';
import { parseCSV, parseTransactionsCSV, serializeTransactionsCSV } from '@/lib/csv';

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});

describe('parseCSV', () => {
  it('handles quotes, commas, escaped quotes, CRLF and BOM', () => {
    const text = '\uFEFFa,b,c\r\n1,"x, y","say ""hi"""\r\n2,"multi\nline",\r\n';
    expect(parseCSV(text)).toEqual([
      ['a', 'b', 'c'],
      ['1', 'x, y', 'say "hi"'],
      ['2', 'multi\nline', ''],
    ]);
  });
});

describe('serialize', () => {
  it('writes the header and plain decimal amounts', async () => {
    const cats = await listCategories();
    const t = await addTransaction({
      amount: 123450,
      categoryId: cats[0]!.id,
      date: '2026-12-01',
      title: 'ข้าว, กาแฟ',
    });
    expect(serializeTransactionsCSV([t], cats)).toBe(
      'date,amount,title,category\r\n2026-12-01,1234.50,"ข้าว, กาแฟ",Food\r\n',
    );
  });
});

describe('round trip', () => {
  it('export then import equals the original', async () => {
    const cats = await listCategories();
    const originals = [
      { amount: 5000, categoryId: cats[0]!.id, date: '2026-11-02', title: 'มื้อเช้า "พิเศษ"' },
      { amount: 1, categoryId: cats[1]!.id, date: '2026-11-03' },
      { amount: 999_999_999, categoryId: cats[2]!.id, date: '2026-12-01', title: 'บรรทัด\nสอง' },
    ];
    for (const o of originals) await addTransaction(o);
    const csv = serializeTransactionsCSV(await db.transactions.toArray(), cats);

    await db.transactions.clear();
    const parsed = parseTransactionsCSV(csv, cats);
    expect(parsed.errors).toEqual([]);
    expect(parsed.newCategories).toEqual([]);
    expect((await importCsvRows(parsed.rows)).items).toBe(3);

    const after = (await db.transactions.toArray()).sort((a, b) => a.date.localeCompare(b.date));
    expect(
      after.map(({ amount, categoryId, date, title }) => ({ amount, categoryId, date, title })),
    ).toEqual(originals.map((o) => ({ ...o, title: o.title })));
    expect(after.every((t) => t.source === 'import')).toBe(true);
    // Exporting again gives the same CSV.
    expect(serializeTransactionsCSV(after, cats)).toBe(csv);
  });

  it('creates unknown categories automatically', async () => {
    const cats = await listCategories();
    const csv =
      'date,amount,category,title\n2026-12-01,99,กาแฟ,\n2026-12-02,1.5,กาแฟ,ลาเต้\n2026-12-03,10,FOOD,\n2026-12-04,10,transport,\n';
    const parsed = parseTransactionsCSV(csv, cats);
    expect(parsed.newCategories).toEqual(['กาแฟ']);
    expect((await importCsvRows(parsed.rows)).items).toBe(4);
    const after = await listCategories();
    expect(after).toHaveLength(cats.length + 1);
    const coffee = after.find((c) => c.name === 'กาแฟ')!;
    expect(coffee.archived).toBe(false);
    expect(await db.transactions.where('categoryId').equals(coffee.id).count()).toBe(2);
  });

  it('reports invalid rows and keeps valid ones (v1 note header)', async () => {
    const cats = await listCategories();
    const csv =
      'date,amount,category,note\n2026-02-30,10,อาหาร,\n2026-12-01,abc,อาหาร,\n2026-12-01,10,,\n2026-12-01,1.234,อาหาร,\n2026-12-01,"1,250.50",อาหาร,ok\n';
    const parsed = parseTransactionsCSV(csv, cats);
    expect(parsed.errors.map((e) => e.line)).toEqual([2, 3, 4, 5]);
    expect(parsed.rows).toEqual([
      { line: 6, date: '2026-12-01', amount: 125050, category: 'อาหาร', title: 'ok' },
    ]);
  });
});
