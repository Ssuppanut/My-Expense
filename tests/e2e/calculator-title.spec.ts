import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

type Bundle = Record<string, Record<string, string>>;
const load = (lang: string): Bundle =>
  JSON.parse(readFileSync(new URL(`../../src/locales/${lang}.json`, import.meta.url), 'utf8'));
const en = load('en');
const th = load('th');

test.use({ locale: 'en-US', viewport: { width: 390, height: 844 } });

async function openQuickAdd(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: en.dashboard!.loadSample! }).click();
  await page.getByRole('button', { name: en.quickAdd!.open!, exact: true }).click();
  return page.getByRole('group', { name: en.quickAdd!.keypad });
}

const press = async (keypad: ReturnType<Page['getByRole']>, label: string) =>
  keypad.getByRole('button', { name: label, exact: true }).click();

test('keypad adds up a calculation, then saves the result', async ({ page }) => {
  const keypad = await openQuickAdd(page);
  const display = page.getByTestId('amount-display');

  for (const k of ['6', '5']) await press(keypad, k);
  await press(keypad, en.quickAdd!.plus!);
  for (const k of ['3', '5']) await press(keypad, k);
  await expect(display).toContainText('65 + 35');
  await expect(display).toContainText('= $100');

  // The main button resolves the calculation first.
  await page.getByTestId('calc-equals').click();
  await expect(display).toHaveText('$100');
  await expect(page.getByTestId('calc-equals')).toHaveCount(0);
  await page.getByRole('button', { name: en.common!.save, exact: true }).waitFor();
});

test('calculation: multiply, repeated operator and division by zero', async ({ page }) => {
  const keypad = await openQuickAdd(page);
  const display = page.getByTestId('amount-display');

  await press(keypad, '9');
  await press(keypad, en.quickAdd!.times!);
  await press(keypad, en.quickAdd!.plus!); // replaces the multiply sign
  await press(keypad, '1');
  await expect(display).toContainText('9 + 1');
  await expect(display).toContainText('= $10');

  await press(keypad, en.quickAdd!.divide!);
  await press(keypad, '0');
  await expect(display).toContainText('= ?');
  await expect(page.getByTestId('calc-equals')).toBeDisabled();
  // A category tap must not save an invalid calculation.
  await page.getByRole('radio', { name: 'Food' }).click();
  await expect(page.getByText(en.quickAdd!.saved!)).toHaveCount(0);
});

test('category tap saves the calculated amount; physical keyboard works', async ({ page }) => {
  await openQuickAdd(page);
  const display = page.getByTestId('amount-display');
  await page.keyboard.type('65+35*2');
  await expect(display).toContainText('65 + 35 × 2');
  await expect(display).toContainText('= $135');
  await page.keyboard.press('Enter'); // resolves, does not save yet
  await expect(display).toHaveText('$135');
  await page.keyboard.type('-35');
  await expect(display).toContainText('= $100');
  await page.getByRole('radio', { name: 'Food' }).click();
  await expect(page.getByText(en.quickAdd!.saved!)).toBeVisible();
});

test('opening a sheet moves focus into it, and closing returns it', async ({ page }) => {
  await openQuickAdd(page);
  const hiddenFocus = () =>
    page.evaluate(() => !!document.activeElement?.closest('[aria-hidden="true"]'));
  expect(await hiddenFocus()).toBe(false);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: en.quickAdd!.open!, exact: true })).toBeFocused();
});

test('language sheet shows its title once', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: new RegExp(en.settings!.language!) }).click();
  await expect(page.getByText(en.settings!.pickLanguage!)).toHaveCount(1);
  await expect(page.getByRole('heading', { name: en.settings!.pickLanguage! })).toHaveCount(1);
});

test('the page title follows the language', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(en.app!.title!);
  await page.goto('/settings');
  await page.getByRole('button', { name: new RegExp(en.settings!.language!) }).click();
  await page.getByRole('radio', { name: 'ไทย' }).click();
  await expect(page).toHaveTitle(th.app!.title!);
  await page.reload();
  await expect(page).toHaveTitle(th.app!.title!);
});

test('bills: no page title bar, floating + always adds a bill', async ({ page }) => {
  await page.goto('/subscriptions');
  // Empty: the empty state button and the floating + both offer the action.
  await expect(page.getByText(en.subscriptions!.emptyTitle!)).toBeVisible();
  await expect(page.getByRole('button', { name: en.subscriptions!.add! })).toHaveCount(2);
  await page.getByRole('button', { name: en.subscriptions!.add! }).first().click();
  await page.getByLabel(en.subscriptions!.name!).fill('Netflix');
  await page.getByLabel(en.subscriptions!.amount!).fill('10');
  await page.getByLabel(en.subscriptions!.category!).selectOption({ index: 1 });
  await page.getByRole('button', { name: en.common!.save, exact: true }).click();
  await expect(page.getByTestId('due-list').getByText('Netflix')).toBeVisible();

  // With bills, only the floating + remains; the old header button is gone.
  const fab = page.getByRole('button', { name: en.subscriptions!.add! });
  await expect(fab).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveClass(/sr-only/);
  await fab.click();
  await expect(page.getByLabel(en.subscriptions!.name!)).toBeVisible();
});
