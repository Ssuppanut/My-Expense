import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fakeGoogle, type DriveStore } from './fake-google';

type Bundle = Record<string, Record<string, string>>;
const en: Bundle = JSON.parse(
  readFileSync(new URL('../../src/locales/en.json', import.meta.url), 'utf8'),
);
const w = (key: string) => en.welcome![key]!;

// A brand new device: nothing stored, so the welcome screen shows.
test.use({
  locale: 'en-US',
  timezoneId: 'Asia/Bangkok',
  storageState: { cookies: [], origins: [] },
});

const nav = (page: Page) => page.getByRole('navigation', { name: en.nav!.label });
const newStore = (): DriveStore => ({ name: '', body: '', id: '', calls: 0 });

test('a new device asks where to keep the data; "On this device" starts the app and is remembered', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: w('title') })).toBeVisible();
  await expect(page.getByText(w('subtitle'))).toBeVisible();
  await expect(nav(page)).toHaveCount(0);

  await page.getByTestId('welcome-device').click();
  await expect(nav(page)).toBeVisible();
  await expect(page.getByText(en.dashboard!.emptyTitle!)).toBeVisible();

  await page.reload();
  await expect(nav(page)).toBeVisible();
  await expect(page.getByRole('heading', { name: w('title') })).toHaveCount(0);
});

test('someone who already has data never sees it, and clearing data later does not bring it back', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByTestId('welcome-device').click();
  await page.getByRole('button', { name: en.dashboard!.loadSample! }).click();
  await expect(page.getByTestId('month-total')).toBeVisible();

  // Pretend this is an older install that never stored the choice.
  await page.evaluate(() => localStorage.removeItem('welcomeDone'));
  await page.reload();
  await expect(page.getByTestId('month-total')).toBeVisible();
  await expect(page.getByRole('heading', { name: w('title') })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('welcomeDone'))).toBe('1');
});

test('Drive with no copy: connects, starts fresh and says so', async ({ page }) => {
  await fakeGoogle(page, newStore());
  await page.goto('/');
  await page.getByTestId('welcome-drive').click();
  await expect(page.getByText(w('noCopy'))).toBeVisible();
  await expect(nav(page)).toBeVisible();
  await page.goto('/settings/data');
  await expect(page.getByTestId('drive-backup')).toBeVisible();
});

test('Drive with a copy: offers to restore it on a second device', async ({ page, browser }) => {
  const drive = newStore();
  // Device 1 saves a backup to Drive.
  await fakeGoogle(page, drive);
  await page.goto('/');
  await page.getByTestId('welcome-device').click();
  await page.getByRole('button', { name: en.dashboard!.loadSample! }).click();
  await expect(page.getByTestId('month-total')).toBeVisible();
  const total = await page.getByTestId('month-total').textContent();
  await page.goto('/settings/data');
  await page.getByTestId('drive-connect').click();
  await page.getByTestId('drive-backup').click();
  await expect(page.getByText(en.data!.driveSaved!)).toBeVisible();
  const count = JSON.parse(drive.body).data.transactions.length;

  // Device 2 is brand new and signs in to the same Google account.
  const ctx2 = await browser.newContext({
    locale: 'en-US',
    timezoneId: 'Asia/Bangkok',
    storageState: { cookies: [], origins: [] },
  });
  const page2 = await ctx2.newPage();
  await fakeGoogle(page2, drive);
  await page2.goto('/');
  await page2.getByTestId('welcome-drive').click();
  await expect(page2.getByTestId('welcome-found')).toContainText(`${count} items`);
  await page2.getByRole('button', { name: w('restore') }).click();
  await expect(page2.getByTestId('month-total')).toHaveText(total!);
  await page2.reload();
  await expect(page2.getByTestId('month-total')).toHaveText(total!);
  await ctx2.close();
});

test('"Start fresh" keeps Drive connected but loads nothing', async ({ page, browser }) => {
  const drive = newStore();
  await fakeGoogle(page, drive);
  await page.goto('/');
  await page.getByTestId('welcome-device').click();
  await page.getByRole('button', { name: en.dashboard!.loadSample! }).click();
  await expect(page.getByTestId('month-total')).toBeVisible();
  await page.goto('/settings/data');
  await page.getByTestId('drive-connect').click();
  await page.getByTestId('drive-backup').click();
  await expect(page.getByText(en.data!.driveSaved!)).toBeVisible();

  const ctx2 = await browser.newContext({
    locale: 'en-US',
    storageState: { cookies: [], origins: [] },
  });
  const page2 = await ctx2.newPage();
  await fakeGoogle(page2, drive);
  await page2.goto('/');
  await page2.getByTestId('welcome-drive').click();
  await page2.getByRole('button', { name: w('startFresh') }).click();
  await expect(page2.getByText(en.dashboard!.emptyTitle!)).toBeVisible();
  await page2.goto('/settings/data');
  await expect(page2.getByTestId('drive-backup')).toBeVisible();
  await ctx2.close();
});

test('closing the Google popup keeps the choice open', async ({ page }) => {
  await fakeGoogle(page, newStore());
  await page.goto('/');
  await page.evaluate(() => (window.__gMode = 'cancel'));
  await page.getByTestId('welcome-drive').click();
  await expect(page.getByTestId('welcome-drive')).toBeEnabled();
  await expect(page.getByRole('heading', { name: w('title') })).toBeVisible();
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
});

test('language and currency can be picked before starting', async ({ page }) => {
  const th: Bundle = JSON.parse(
    readFileSync(new URL('../../src/locales/th.json', import.meta.url), 'utf8'),
  );
  await page.goto('/');
  const locale = page.getByTestId('welcome-locale');

  await locale.getByRole('button', { name: en.settings!.language! }).click();
  await page.getByRole('radio', { name: 'ไทย' }).click();
  await expect(page.getByRole('heading', { name: th.welcome!.title! })).toBeVisible();

  await locale.getByRole('button', { name: th.settings!.currency! }).click();
  await page.getByRole('radio', { name: /^JPY/ }).click();
  await expect(locale.getByRole('button', { name: th.settings!.currency! })).toContainText('JPY');

  await page.getByTestId('welcome-device').click();
  await page.reload();
  await page.goto('/settings');
  await expect(page.locator('#language-row')).toContainText('ไทย');
  await expect(page.locator('#currency-row')).toContainText('JPY');
});
