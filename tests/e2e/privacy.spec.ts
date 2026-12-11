import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

type Bundle = Record<string, Record<string, string>>;
const load = (lang: string): Bundle =>
  JSON.parse(readFileSync(new URL(`../../src/locales/${lang}.json`, import.meta.url), 'utf8'));
const en = load('en');
const th = load('th');

test.describe('on a brand new device', () => {
  test.use({ locale: 'en-US', storageState: { cookies: [], origins: [] } });

  test('/privacy opens directly: no welcome screen, no tab bar, all sections and the contact link', async ({
    page,
  }) => {
    await page.goto('/privacy');
    await expect(page.getByRole('heading', { level: 1, name: en.privacy!.title })).toBeVisible();
    await expect(page.getByRole('heading', { name: en.welcome!.title })).toHaveCount(0);
    await expect(page.getByRole('navigation')).toHaveCount(0);
    for (const key of ['data', 'drive', 'google', 'sharing', 'control', 'contact']) {
      await expect(
        page.getByRole('heading', { level: 2, name: en.privacy![`${key}Title`] }),
      ).toBeVisible();
    }
    await expect(page.getByText('Google API Services User Data Policy')).toBeVisible();
    await expect(page.getByRole('link', { name: en.privacy!.contactLink })).toHaveAttribute(
      'href',
      'https://github.com/Ssuppanut/My-Expense/issues',
    );
    // Reloading the address works too (the host serves the app for this path).
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: en.privacy!.title })).toBeVisible();
  });

  test('the welcome screen links to it, and the back link returns to the app', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: en.privacy!.link }).click();
    await expect(page).toHaveURL(/\/privacy$/);
    await page.getByRole('link', { name: en.common!.goHome }).click();
    await expect(page.getByRole('heading', { name: en.welcome!.title })).toBeVisible();
  });
});

test.describe('in the app', () => {
  test.use({ locale: 'en-US' });

  test('Settings and the Google Drive card link to the policy', async ({ page }) => {
    await page.goto('/settings');
    await page.getByRole('link', { name: en.privacy!.link }).click();
    await expect(page.getByRole('heading', { level: 1, name: en.privacy!.title })).toBeVisible();

    await page.goto('/settings/data');
    await page
      .getByRole('region', { name: en.data!.driveTitle })
      .getByRole('link', { name: en.privacy!.link })
      .click();
    await expect(page).toHaveURL(/\/privacy$/);
  });
});

test.describe('language', () => {
  test.use({ locale: 'th-TH', storageState: { cookies: [], origins: [] } });

  test('the policy follows the device language', async ({ page }) => {
    await page.goto('/privacy');
    await expect(page.getByRole('heading', { level: 1, name: th.privacy!.title })).toBeVisible();
    await expect(page.getByText(th.privacy!.dataBody!)).toBeVisible();
  });
});
