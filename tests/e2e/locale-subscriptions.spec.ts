import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

type Bundle = Record<string, Record<string, string>>;
const load = (lang: string): Bundle =>
  JSON.parse(readFileSync(new URL(`../../src/locales/${lang}.json`, import.meta.url), 'utf8'));
const de = load('de');
const ja = load('ja');
const fill = (s: string, vars: Record<string, string>) =>
  s.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? '');

// A German phone at 375 px wide.
test.use({ locale: 'de-DE', viewport: { width: 375, height: 812 } });

async function expectNoHorizontalOverflow(page: Page) {
  const width = await page.evaluate<number>('document.documentElement.scrollWidth');
  expect(width).toBeLessThanOrEqual(375);
}

const nav = (page: Page, b: Bundle) => page.getByRole('navigation', { name: b.nav!.label });

test('device language, switching language and currency, titles and subscriptions', async ({
  page,
}) => {
  // 1. Auto picks German and EUR from the device.
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de-DE');
  await expect(nav(page, de).getByRole('link', { name: de.nav!.dashboard })).toBeVisible();

  // 2. Add an expense with a title. The keypad shows the German decimal comma.
  await page.getByRole('button', { name: de.quickAdd!.open, exact: true }).click();
  const keypad = page.getByRole('group', { name: de.quickAdd!.keypad });
  await keypad.getByRole('button', { name: '1', exact: true }).click();
  await keypad.getByRole('button', { name: '2', exact: true }).click();
  await expect(keypad.getByRole('button', { name: de.quickAdd!.decimal })).toHaveText(',');
  await keypad.getByRole('button', { name: de.quickAdd!.decimal }).click();
  await keypad.getByRole('button', { name: '5', exact: true }).click();
  await expect(page.getByTestId('amount-display')).toHaveText('12,5 €');
  await page.getByRole('textbox', { name: de.quickAdd!.titleLabel }).fill('Mittagessen');
  await page.getByRole('radio', { name: de.categories!.food }).click();
  await expect(page.getByText(de.quickAdd!.saved)).toBeVisible();
  await expect(page.getByTestId('month-total')).toHaveText('12,50 €');
  await expect(page.getByRole('button', { name: /Mittagessen/ }).first()).toBeVisible();
  await expectNoHorizontalOverflow(page);

  // 3. Switch to Japanese and JPY in Settings. Changes apply without a reload.
  await nav(page, de).getByRole('link', { name: de.nav!.settings }).click();
  await page.getByRole('button', { name: new RegExp(de.settings!.language!) }).click();
  await page.getByRole('radio', { name: '日本語' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', /^ja/);
  await page.getByRole('button', { name: new RegExp(ja.settings!.currency!) }).click();
  await page.getByRole('radio', { name: /^JPY/ }).click();

  for (const key of ['dashboard', 'transactions', 'subscriptions', 'settings']) {
    await expect(nav(page, ja).getByRole('link', { name: ja.nav![key] })).toBeVisible();
  }
  for (const path of ['/', '/transactions', '/subscriptions', '/settings']) {
    await page.goto(path);
    await expect(nav(page, ja)).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }

  // 4. The choice survives a reload.
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', /^ja/);
  await expect(nav(page, ja).getByRole('link', { name: ja.nav!.settings })).toBeVisible();
  expect(await page.evaluate(() => [localStorage.language, localStorage.currency])).toEqual([
    'ja',
    'JPY',
  ]);
  await page.goto('/');
  // 12.50 shows as a whole yen amount.
  await expect(page.getByTestId('month-total')).toHaveText(/^[¥￥]13$/);

  // 5. Create a subscription and see it in the due list and the summary card.
  await nav(page, ja).getByRole('link', { name: ja.nav!.subscriptions }).click();
  await expect(page.getByText(ja.subscriptions!.emptyTitle!)).toBeVisible();
  await page.getByRole('button', { name: ja.subscriptions!.add }).first().click();
  await page.getByLabel(ja.subscriptions!.name!).fill('Netflix');
  await page.getByLabel(ja.subscriptions!.amount!).fill('1490');
  await page.getByLabel(ja.subscriptions!.category!).selectOption({
    label: ja.categories!.entertainment!,
  });
  await page.getByRole('button', { name: ja.common!.save, exact: true }).click();
  await expect(page.getByTestId('due-list').getByText('Netflix')).toBeVisible();
  await expect(page.getByTestId('fixed-per-month')).toHaveText(/^[¥￥]1,490$/);
  await expectNoHorizontalOverflow(page);

  // 6. Pause it: it leaves the due list and the fixed costs.
  await page
    .getByRole('switch', { name: fill(ja.subscriptions!.activeToggle!, { name: 'Netflix' }) })
    .click();
  await expect(page.getByTestId('due-list')).toHaveCount(0);
  await expect(page.getByText(`${ja.subscriptions!.paused} (1)`)).toBeVisible();
  await expect(page.getByTestId('fixed-per-month')).toHaveText(/^[¥￥]0$/);

  // 7. Back to Auto for both: German and EUR again.
  await nav(page, ja).getByRole('link', { name: ja.nav!.settings }).click();
  await page.getByRole('button', { name: new RegExp(ja.settings!.language!) }).click();
  await page
    .getByRole('radio', { name: new RegExp(`^${ja.settings!.auto!.replace(/[()]/g, '.')}`) })
    .click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de-DE');
  await page.getByRole('button', { name: new RegExp(de.settings!.currency!) }).click();
  await page
    .getByRole('radio', { name: new RegExp(`^${de.settings!.auto!.replace(/[()]/g, '.')}`) })
    .click();
  expect(await page.evaluate(() => [localStorage.language, localStorage.currency])).toEqual([
    'auto',
    'auto',
  ]);
  // The bill due today was recorded as ¥1,490. Amounts are never converted, so the total
  // is now 1,490 + 12.50 shown in euros.
  await page.goto('/');
  await expect(page.getByTestId('month-total')).toHaveText('1.502,50 €');
});
