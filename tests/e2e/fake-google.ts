import { expect, type Page, type Route } from '@playwright/test';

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
export interface DriveStore {
  name: string;
  body: string;
  id: string;
  calls: number;
}

/** Pass the same store to two pages to model one Google account on two devices. */
export async function fakeGoogle(
  page: Page,
  store: DriveStore = { name: '', body: '', id: '', calls: 0 },
) {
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
