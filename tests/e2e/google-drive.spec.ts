import { expect, test, type Page, type Route } from '@playwright/test';
import { readFileSync } from 'node:fs';

type Bundle = Record<string, Record<string, string>>;
const en: Bundle = JSON.parse(
  readFileSync(new URL('../../src/locales/en.json', import.meta.url), 'utf8'),
);
const d = (key: string) => en.data![key]!;

test.use({ locale: 'en-US', timezoneId: 'Asia/Bangkok' });

declare global {
  interface Window {
    __gMode?: 'ok' | 'cancel' | 'deny';
    __revoked?: string[];
  }
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};

/** Fake Google: the sign-in script and the Drive REST API, with one in-memory file. */
async function fakeGoogle(page: Page) {
  const store = { name: '', body: '', id: '', calls: 0 };
  await page.route('https://accounts.google.com/gsi/client', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.google={accounts:{oauth2:{
        initTokenClient:(cfg)=>({requestAccessToken:()=>{
          const m=window.__gMode||'ok';
          if(m==='cancel') cfg.error_callback({type:'popup_closed'});
          else if(m==='deny') cfg.callback({error:'access_denied'});
          else cfg.callback({access_token:'tok',expires_in:3600,scope:'https://www.googleapis.com/auth/drive.appdata'});
        }}),
        revoke:(t,done)=>{(window.__revoked=window.__revoked||[]).push(t); if(done) done();}
      }}};`,
    }),
  );
  await page.route('https://www.googleapis.com/**', async (route: Route) => {
    const req = route.request();
    const json = (v: unknown) =>
      route.fulfill({ contentType: 'application/json', headers: CORS, body: JSON.stringify(v) });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    store.calls++;
    expect(req.headers().authorization).toBe('Bearer tok');
    const url = new URL(req.url());
    if (req.method() === 'GET' && url.searchParams.get('alt') === 'media') {
      return route.fulfill({ headers: CORS, body: store.body });
    }
    if (req.method() === 'GET') {
      const files = store.id ? [{ id: store.id, modifiedTime: '2026-12-11T05:00:00Z' }] : [];
      return json({ files });
    }
    const text = req.postData() ?? '';
    if (req.method() === 'POST') {
      const parts = text.split('\r\n\r\n');
      const meta = JSON.parse(parts[1]!.split('\r\n')[0]!);
      expect(meta.parents).toEqual(['appDataFolder']);
      store.name = meta.name;
      store.id = 'file1';
      store.body = parts[2]!.split('\r\n--')[0]!;
    } else {
      store.body = text;
    }
    return json({ id: store.id, modifiedTime: '2026-12-11T05:00:00Z' });
  });
  return store;
}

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
