import { expect, test, type Page } from '@playwright/test';
import { fakeGoogle } from './fake-google';
import { readFileSync } from 'node:fs';

type Bundle = Record<string, Record<string, string>>;
const en: Bundle = JSON.parse(
  readFileSync(new URL('../../src/locales/en.json', import.meta.url), 'utf8'),
);
const d = (key: string) => en.data![key]!;

test.use({ locale: 'en-US', timezoneId: 'Asia/Bangkok' });

async function openData(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: en.dashboard!.loadSample! }).click();
  await expect(page.getByTestId('month-total')).toBeVisible();
  await page.goto('/settings/data');
}

const row = (page: Page, id: string) => page.getByTestId(id);

test('connect, back up to Drive, then restore replaces the data again', async ({ page }) => {
  const drive = await fakeGoogle(page);
  await openData(page);
  await expect(page.getByTestId('drive-status')).toHaveCount(0);

  await row(page, 'drive-connect').click();
  await expect(page.getByTestId('drive-status')).toContainText(d('driveConnectedNoCopy'));
  await expect(row(page, 'drive-connect')).toHaveCount(0);
  // The choice survives a reload.
  await page.reload();
  await expect(row(page, 'drive-backup')).toBeVisible();

  await row(page, 'drive-backup').click();
  await expect(page.getByText(d('driveSaved'))).toBeVisible();
  expect(drive.name).toBe('my-expense-backup.json');
  const saved = JSON.parse(drive.body);
  expect(saved.app).toBe('my-expense');
  const savedCount = saved.data.transactions.length;
  expect(savedCount).toBeGreaterThan(5);
  await expect(page.getByTestId('drive-status')).toContainText('Dec');
  await expect(page.getByTestId('last-backup')).toContainText('Last backup:');

  // Change the local data, then restore the copy from Drive.
  await page.goto('/');
  const before = await page.getByTestId('month-total').textContent();
  await page.getByRole('button', { name: en.quickAdd!.open!, exact: true }).click();
  const keypad = page.getByRole('group', { name: en.quickAdd!.keypad });
  await keypad.getByRole('button', { name: '9', exact: true }).click();
  await page.getByRole('radio', { name: 'Food' }).click();
  await expect(page.getByText(en.quickAdd!.saved!)).toBeVisible();
  await expect(page.getByTestId('month-total')).not.toHaveText(before!);

  await page.goto('/settings/data');
  await row(page, 'drive-restore').click();
  await expect(page.getByRole('alertdialog')).toContainText(d('replaceTitle'));
  await page.getByRole('button', { name: d('replaceConfirm') }).click();
  await expect(page.getByText(d('imported'))).toBeVisible();
  await page.goto('/');
  await expect(page.getByTestId('month-total')).toHaveText(before!);
});

test('closing the Google popup is silent and does not connect', async ({ page }) => {
  await fakeGoogle(page);
  await openData(page);
  await page.evaluate(() => (window.__gMode = 'cancel'));
  await row(page, 'drive-connect').click();
  await expect(row(page, 'drive-connect')).toBeEnabled();
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
  await expect(row(page, 'drive-backup')).toHaveCount(0);
});

test('refusing access shows a message and does not connect', async ({ page }) => {
  await fakeGoogle(page);
  await openData(page);
  await page.evaluate(() => (window.__gMode = 'deny'));
  await row(page, 'drive-connect').click();
  await expect(page.getByText(d('driveErrDenied'))).toBeVisible();
  await expect(row(page, 'drive-connect')).toBeVisible();
});

test('restore with nothing on Drive says so and changes nothing', async ({ page }) => {
  await fakeGoogle(page);
  await openData(page);
  await row(page, 'drive-connect').click();
  await row(page, 'drive-restore').click();
  await expect(page.getByText(d('driveNoCopy'))).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
});

test('disconnect revokes access and brings back the connect button', async ({ page }) => {
  await fakeGoogle(page);
  await openData(page);
  await row(page, 'drive-connect').click();
  await row(page, 'drive-disconnect').click();
  await expect(row(page, 'drive-connect')).toBeVisible();
  expect(await page.evaluate(() => window.__revoked)).toEqual(['tok']);
  await page.reload();
  await expect(row(page, 'drive-connect')).toBeVisible();
});

test('without a connection the app never calls Google', async ({ page }) => {
  const calls: string[] = [];
  page.on('request', (r) => {
    if (/google/.test(new URL(r.url()).hostname)) calls.push(r.url());
  });
  await openData(page);
  await page.goto('/');
  await page.goto('/settings');
  expect(calls).toEqual([]);
});
