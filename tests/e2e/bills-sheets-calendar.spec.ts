/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

type Bundle = Record<string, Record<string, string>>;
const en: Bundle = JSON.parse(
  readFileSync(new URL('../../src/locales/en.json', import.meta.url), 'utf8'),
);
const s = (ns: string, key: string) => en[ns]![key]!;

test.use({ locale: 'en-US', timezoneId: 'Asia/Bangkok' });

/* ---------- dates in the browser's time zone ---------- */

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function bangkokToday(): Date {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' })
    .format(new Date())
    .split('-')
    .map(Number);
  return new Date(y!, m! - 1, d!);
}
const today = bangkokToday();
const todayISO = iso(today);
const monthOf = (offset: number) =>
  iso(new Date(today.getFullYear(), today.getMonth() + offset, 1));
const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();

/* ---------- seeding IndexedDB directly ---------- */

interface Row {
  [k: string]: unknown;
}

async function categoryIds(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('my-expense');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const rows = await new Promise<{ id: string; order: number }[]>((res) => {
      const req = db.transaction('categories').objectStore('categories').getAll();
      req.onsuccess = () => res(req.result as { id: string; order: number }[]);
    });
    db.close();
    return rows.sort((a, b) => a.order - b.order).map((c) => c.id);
  });
}

async function seed(page: Page, data: Record<string, Row[]>) {
  await page.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('my-expense');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction(Object.keys(data), 'readwrite');
    for (const [store, rows] of Object.entries(data)) {
      for (const row of rows) tx.objectStore(store).put(row);
    }
    await new Promise((res, rej) => {
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  }, data);
}

async function readAll(page: Page, store: string): Promise<Row[]> {
  return page.evaluate(async (store) => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('my-expense');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const rows = await new Promise<Row[]>((res) => {
      const req = db.transaction(store).objectStore(store).getAll();
      req.onsuccess = () => res(req.result as Row[]);
    });
    db.close();
    return rows;
  }, store);
}

const stamp = new Date().toISOString();
const expense = (id: string, date: string, amount: number, categoryId: string, title: string) => ({
  id,
  type: 'expense',
  amount,
  categoryId,
  date,
  title,
  source: 'manual',
  createdAt: stamp,
  updatedAt: stamp,
});

async function openApp(page: Page, path = '/') {
  await page.goto(path);
  await expect(page.getByRole('navigation', { name: s('nav', 'label') })).toBeVisible();
}

/* ---------- Part E: clear a month ---------- */

test.describe('mobile 375 px', () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

  test('clear this month: count, cancel, delete only that month, undo', async ({ page }) => {
    await openApp(page);
    const [food] = await categoryIds(page);
    await seed(page, {
      transactions: [
        expense('a1', `${monthOf(0)}`, 1000, food!, 'Coffee'),
        expense('a2', todayISO, 2550, food!, 'Lunch'),
        expense('b1', `${monthOf(-1)}`, 4000, food!, 'Old dinner'),
      ],
    });
    await page.goto('/transactions');
    await expect(page.getByRole('button', { name: /Coffee/ }).first()).toBeVisible();

    const clear = page.getByRole('button', { name: s('transactions', 'clearMonth') });
    await clear.click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('2 items totalling $35.50');
    // Focus starts on Cancel.
    await expect(dialog.getByRole('button', { name: s('common', 'cancel') })).toBeFocused();
    await dialog.getByRole('button', { name: s('common', 'cancel') }).click();
    await expect(page.getByRole('button', { name: /Lunch/ }).first()).toBeVisible();

    await clear.click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: s('common', 'delete') })
      .click();
    await expect(page.getByText(s('transactions', 'emptyTitle'))).toBeVisible();
    await expect(clear).toBeDisabled();
    expect((await readAll(page, 'transactions')).map((t) => t.id)).toEqual(['b1']);

    await page.getByRole('button', { name: s('common', 'undo') }).click();
    await expect(page.getByRole('button', { name: /Lunch/ }).first()).toBeVisible();
    const ids = (await readAll(page, 'transactions')).map((t) => t.id).sort();
    expect(ids).toEqual(['a1', 'a2', 'b1']);
  });

  test('menus and pickers open as bottom sheets; the native date input stays', async ({ page }) => {
    await openApp(page);
    const [food, transport] = await categoryIds(page);
    await seed(page, {
      transactions: [
        expense('t1', todayISO, 1200, food!, 'Noodles'),
        expense('t2', todayISO, 900, transport!, 'Bus'),
      ],
    });
    await page.goto('/transactions');

    // All categories filter: checkbox rows with Clear and Done.
    await page.getByRole('button', { name: /Category: All categories/ }).click();
    const sheet = page.getByTestId('popover-sheet');
    await expect(sheet).toBeVisible();
    const foodBox = sheet.getByRole('checkbox', { name: en.categories!.food });
    await foodBox.click();
    await expect(foodBox).toBeChecked();
    await expect(page.getByRole('button', { name: /Bus/ })).toHaveCount(0);
    await sheet.getByRole('button', { name: s('common', 'done') }).click();
    await expect(sheet).toBeHidden();
    await page.getByRole('button', { name: /^Category: / }).click();
    await page
      .getByTestId('popover-sheet')
      .getByRole('button', { name: s('transactions', 'clearFilters') })
      .click();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('popover-sheet')).toBeHidden();

    // Transaction row menu: a sheet with large rows; Delete closes it and deletes.
    await page.getByRole('button', { name: /Options for Noodles/ }).click();
    const menu = page.getByTestId('menu-sheet');
    await expect(menu).toBeVisible();
    const del = menu.getByRole('button', { name: s('common', 'delete') });
    expect((await del.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await del.click();
    await expect(menu).toBeHidden();
    await expect(page.getByText(s('transactions', 'deleted'))).toBeVisible();

    // Month picker.
    await page.getByRole('button', { name: new RegExp(s('month', 'pick')) }).click();
    await expect(page.getByTestId('popover-sheet')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('popover-sheet')).toBeHidden();

    // Quick add keeps the native date input.
    await page.getByRole('button', { name: s('quickAdd', 'open'), exact: true }).click();
    await expect(page.locator('input[type="date"]')).toHaveCount(1);
    await expect(page.getByTestId('calendar')).toHaveCount(0);
    await page.keyboard.press('Escape');

    // Bill row menu, and the bill form keeps native date inputs.
    await page.goto('/subscriptions');
    await page
      .getByRole('button', { name: s('subscriptions', 'add') })
      .first()
      .click();
    await expect(page.locator('#sub-start')).toHaveAttribute('type', 'date');
    await page.getByLabel(s('subscriptions', 'name')).fill('Cloud');
    await page.getByLabel(s('subscriptions', 'amount')).fill('3');
    await page.getByLabel(s('subscriptions', 'category')).selectOption({ index: 1 });
    await page.locator('#sub-start').fill(iso(new Date(today.getFullYear() + 1, 0, 5)));
    await page.getByRole('button', { name: s('common', 'save') }).click();
    await page.getByRole('button', { name: /Options for Cloud/ }).click();
    await expect(page.getByTestId('menu-sheet')).toBeVisible();
    await expect(
      page.getByTestId('menu-sheet').getByRole('button', { name: s('subscriptions', 'fillPast') }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('bills record past charges, fill in past charges, coming up this month', async ({
    page,
  }) => {
    await openApp(page);
    const [, , , , bills] = await categoryIds(page);

    // A monthly bill that started two months ago records its charges in those months.
    const start = iso(new Date(today.getFullYear(), today.getMonth() - 2, 1));
    await page.goto('/subscriptions');
    await page
      .getByRole('button', { name: s('subscriptions', 'add') })
      .first()
      .click();
    await page.getByLabel(s('subscriptions', 'name')).fill('Rent');
    await page.getByLabel(s('subscriptions', 'amount')).fill('500');
    await page.getByLabel(s('subscriptions', 'category')).selectOption({ index: 1 });
    await page.locator('#sub-start').fill(start);
    await expect(page.getByText(s('subscriptions', 'startRecordHint'))).toBeVisible();
    await page.getByRole('button', { name: s('common', 'save') }).click();
    await expect(page.getByTestId('due-list')).toContainText('Rent');

    await page.goto(`/transactions?month=${monthOf(-1).slice(0, 7)}`);
    await page.getByRole('button', { name: s('transactions', 'recurringOnly') }).click();
    await expect(page.getByRole('button', { name: /Rent/ }).first()).toBeVisible();

    // An older rule without its past charges: fill them in once, never twice.
    await seed(page, {
      recurringRules: [
        {
          id: 'legacy',
          title: 'Insurance',
          amount: 20000,
          categoryId: bills,
          cycle: 'monthly',
          startDate: start,
          status: 'active',
          generatedThrough: iso(
            new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1),
          ),
          createdAt: stamp,
          updatedAt: stamp,
        },
      ],
    });
    await page.goto('/subscriptions');
    await page.getByRole('button', { name: /Options for Insurance/ }).click();
    await page
      .getByTestId('menu-sheet')
      .getByRole('button', { name: s('subscriptions', 'fillPast') })
      .click();
    const missing = today.getDate() === 1 ? 2 : 3;
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText(`${missing} missing charges`);
    await dialog.getByRole('button', { name: s('subscriptions', 'fillConfirm') }).click();
    await expect(page.getByText(`Recorded ${missing} bills`)).toBeVisible();

    await page.getByRole('button', { name: /Options for Insurance/ }).click();
    await page
      .getByTestId('menu-sheet')
      .getByRole('button', { name: s('subscriptions', 'fillPast') })
      .click();
    await expect(page.getByText(s('subscriptions', 'fillNone'))).toBeVisible();
    const charges = (await readAll(page, 'transactions')).filter((t) => t.recurringId === 'legacy');
    const dates = charges.map((t) => t.date as string);
    expect(new Set(dates).size).toBe(dates.length);
    expect(dates.length).toBe(3);

    // A bill due in a few days shows under "Coming up this month".
    test.skip(today.getDate() === lastDayOfMonth, 'No days left in this month');
    const soon = iso(
      new Date(
        today.getFullYear(),
        today.getMonth(),
        Math.min(today.getDate() + 3, lastDayOfMonth),
      ),
    );
    await page
      .getByRole('button', { name: s('subscriptions', 'add') })
      .first()
      .click();
    await page.getByLabel(s('subscriptions', 'name')).fill('Music');
    await page.getByLabel(s('subscriptions', 'amount')).fill('9.99');
    await page.getByLabel(s('subscriptions', 'category')).selectOption({ index: 1 });
    await page.locator('#sub-start').fill(soon);
    await page.getByRole('button', { name: s('common', 'save') }).click();
    // Wait for the save to finish (the sheet closes) before leaving the page.
    await expect(page.getByLabel(s('subscriptions', 'name'))).toBeHidden();
    await page.goto('/transactions?rec=1');
    const upcoming = page.getByTestId('upcoming');
    await expect(upcoming).toContainText(s('transactions', 'upcomingTitle'));
    await expect(upcoming).toContainText('Music');
    await upcoming.getByRole('link', { name: /Music/ }).click();
    await expect(page).toHaveURL(/\/subscriptions$/);
  });

  test('settings is one group; the save on tap toggle lives on Categories', async ({ page }) => {
    await openApp(page, '/settings');
    // Theme opens a bottom sheet, like language and currency.
    await page.getByRole('button', { name: new RegExp(s('settings', 'theme')) }).click();
    await expect(page.getByRole('heading', { name: s('settings', 'pickTheme') })).toBeVisible();
    await page.getByRole('radio', { name: s('settings', 'dark') }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('button', { name: new RegExp(s('settings', 'theme')) }).click();
    await page.getByRole('radio', { name: s('settings', 'system') }).click();
    await expect(page.getByText(s('settings', 'saveOnTap'))).toHaveCount(0);
    await page.getByRole('link', { name: new RegExp(s('settings', 'categories')) }).click();
    const toggle = page.getByRole('switch', { name: s('settings', 'saveOnTap') });
    await expect(toggle).toBeVisible();
    const before = await toggle.getAttribute('aria-checked');
    await toggle.click();
    await expect(toggle).not.toHaveAttribute('aria-checked', before!);
  });
});

/* ---------- desktop 1280 px ---------- */

test.describe('desktop 1280 px', () => {
  test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false });

  test('menus and pickers open as desktop popovers and menus', async ({ page }) => {
    await openApp(page);
    const [food] = await categoryIds(page);
    await seed(page, { transactions: [expense('d1', todayISO, 1500, food!, 'Tea')] });
    await page.goto('/transactions');

    await page.getByRole('button', { name: /Category: All categories/ }).click();
    await expect(
      page.getByRole('listbox', { name: s('transactions', 'filterCategory') }),
    ).toBeVisible();
    await expect(page.getByTestId('popover-sheet')).toHaveCount(0);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: /Options for Tea/ }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(page.getByTestId('menu-sheet')).toHaveCount(0);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: new RegExp(s('month', 'pick')) }).click();
    await expect(page.getByRole('dialog', { name: s('month', 'pick') })).toBeVisible();
    await expect(page.getByTestId('popover-sheet')).toHaveCount(0);
    await page.keyboard.press('Escape');
  });

  test('the custom calendar in quick add and in the bill form', async ({ page }) => {
    await openApp(page);
    const prev = monthOf(-1).slice(0, 7);

    // Quick add: "Pick date" opens the calendar; future days are disabled.
    await page.getByRole('button', { name: s('quickAdd', 'open'), exact: true }).click();
    await page.getByRole('button', { name: s('common', 'pickDate') }).click();
    const cal = page.getByTestId('calendar');
    await expect(cal).toBeVisible();
    const box = (await cal.locator(`[data-date="${todayISO}"]`).boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(40);
    expect(box.height).toBeGreaterThanOrEqual(40);
    if (today.getDate() < lastDayOfMonth) {
      const tomorrow = iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1));
      await expect(cal.locator(`[data-date="${tomorrow}"]`)).toBeDisabled();
    }
    // Keyboard: PageUp moves a month back, Enter picks.
    await expect(cal.locator(`[data-date="${todayISO}"]`)).toBeFocused();
    await page.keyboard.press('PageUp');
    await expect(cal.getByRole('grid')).toHaveAccessibleName(
      new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
        new Date(today.getFullYear(), today.getMonth() - 1, 1),
      ),
    );
    await cal.locator(`[data-date="${prev}-15"]`).click();
    await expect(cal).toBeHidden();
    const label = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
      new Date(today.getFullYear(), today.getMonth() - 1, 15),
    );
    await expect(page.getByRole('button', { name: label })).toBeVisible();
    await page.keyboard.press('Escape');

    // Bill form: the start date opens the calendar; the month and year selector works.
    await page.getByRole('link', { name: s('nav', 'subscriptions') }).click();
    await page
      .getByRole('button', { name: s('subscriptions', 'add') })
      .first()
      .click();
    await page.locator('#sub-start').click();
    const cal2 = page.getByTestId('calendar');
    await expect(cal2).toBeVisible();
    const cell = (await cal2.locator(`[data-date="${todayISO}"]`).boundingBox())!;
    expect(cell.width).toBeGreaterThanOrEqual(40);
    await cal2.getByRole('button', { name: new RegExp(s('calendar', 'chooseMonthYear')) }).click();
    await cal2.getByRole('button', { name: s('month', 'nextYear') }).click();
    await cal2.getByRole('button', { name: 'Mar', exact: true }).click();
    const target = `${today.getFullYear() + 1}-03-10`;
    await cal2.locator(`[data-date="${target}"]`).click();
    await expect(cal2).toBeHidden();
    await expect(page.locator('#sub-start')).toContainText(
      new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(today.getFullYear() + 1, 2, 10)),
    );
    // The end date cannot be before the start date.
    await page.locator('#sub-end').click();
    await expect(
      page.getByTestId('calendar').locator(`[data-date="${today.getFullYear() + 1}-03-09"]`),
    ).toBeDisabled();
  });
});
