import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

type Bundle = Record<string, Record<string, string>>;
const en: Bundle = JSON.parse(
  readFileSync(new URL('../../src/locales/en.json', import.meta.url), 'utf8'),
);
const d = (key: string) => en.data![key]!;

test.use({ locale: 'en-US', timezoneId: 'Asia/Bangkok' });

declare global {
  interface Window {
    __shared?: { name: string; text: string }[];
  }
}

/** Replace the browser's share sheet with a recorder (or remove it, or make it cancel). */
async function mockShare(page: Page, mode: 'ok' | 'cancel' | 'none') {
  await page.addInitScript((m) => {
    if (m === 'none') {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
      Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
      return;
    }
    window.__shared = [];
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: { files: File[] }) => {
        if (m === 'cancel') throw new DOMException('closed', 'AbortError');
        const f = data.files[0]!;
        window.__shared!.push({ name: f.name, text: await f.text() });
      },
    });
  }, mode);
}

async function loadSample(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: en.dashboard!.loadSample! }).click();
  await expect(page.getByTestId('month-total')).toBeVisible();
}

const banner = (page: Page) => page.getByTestId('backup-reminder');

test('reminder appears with data, "Later" hides it and it stays hidden after a reload', async ({
  page,
}) => {
  await mockShare(page, 'ok');
  await page.goto('/');
  // No data yet: nothing to lose, no reminder.
  await expect(banner(page)).toHaveCount(0);
  await page.getByRole('button', { name: en.dashboard!.loadSample! }).click();
  await expect(banner(page)).toBeVisible();
  await expect(banner(page)).toContainText(d('reminderTitle'));

  await banner(page)
    .getByRole('button', { name: d('reminderLater') })
    .click();
  await expect(banner(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('month-total')).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
});

test('"Back up now" opens the share sheet with a valid backup file and records the day', async ({
  page,
}) => {
  await mockShare(page, 'ok');
  await loadSample(page);
  await banner(page)
    .getByRole('button', { name: d('reminderNow') })
    .click();
  await expect(banner(page)).toHaveCount(0);

  const shared = await page.evaluate(() => window.__shared);
  expect(shared).toHaveLength(1);
  expect(shared![0]!.name).toMatch(/^my-expense-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const backup = JSON.parse(shared![0]!.text);
  expect(backup.app).toBe('my-expense');
  expect(backup.data.transactions.length).toBeGreaterThan(5);

  await page.goto('/settings/data');
  await expect(page.getByTestId('last-backup')).toContainText('Last backup:');
});

test('closing the share sheet is not a backup: the reminder stays', async ({ page }) => {
  await mockShare(page, 'cancel');
  await loadSample(page);
  await banner(page)
    .getByRole('button', { name: d('reminderNow') })
    .click();
  await expect(banner(page)).toBeVisible();
  await page.goto('/settings/data');
  await expect(page.getByTestId('last-backup')).toHaveText(d('neverBackedUp'));
});

test('without a share sheet the backup downloads as a file', async ({ page }) => {
  await mockShare(page, 'none');
  await loadSample(page);
  await page.goto('/settings/data');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: d('exportJson') }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^my-expense-backup-\d{4}-\d{2}-\d{2}\.json$/);
  await expect(page.getByTestId('last-backup')).toContainText('Last backup:');
  // A fresh backup also silences the reminder.
  await page.goto('/');
  await expect(page.getByTestId('month-total')).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
});

test('the reminder can be switched off in Data settings', async ({ page }) => {
  await mockShare(page, 'ok');
  await loadSample(page);
  await expect(banner(page)).toBeVisible();
  await page.goto('/settings/data');
  const toggle = page.getByRole('switch', { name: d('remind') });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await page.goto('/');
  await expect(page.getByTestId('month-total')).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
});
