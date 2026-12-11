import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BACKUP_NAME,
  DRIVE_SCOPE,
  DriveError,
  connectDrive,
  disconnectDrive,
  downloadBackup,
  isDriveConnected,
  lastDriveBackup,
  uploadBackup,
} from '@/lib/googleDrive';

interface FakeFile {
  id: string;
  name: string;
  body: string;
  modifiedTime: string;
}

/** A tiny in-memory Google: the sign-in popup and the Drive REST calls the app uses. */
function fakeGoogle(opts: { scope?: string; error?: string; popupError?: string } = {}) {
  const files: FakeFile[] = [];
  const state = { tokens: 0, revoked: [] as string[], rejectTokens: 0, requests: [] as string[] };
  (window as unknown as { google: unknown }).google = {
    accounts: {
      oauth2: {
        initTokenClient: (cfg: {
          callback: (r: object) => void;
          error_callback: (e: object) => void;
        }) => ({
          requestAccessToken: () => {
            if (opts.popupError) return cfg.error_callback({ type: opts.popupError });
            state.tokens++;
            if (opts.error) return cfg.callback({ error: opts.error });
            cfg.callback({
              access_token: `tok${state.tokens}`,
              expires_in: 3600,
              scope: opts.scope ?? DRIVE_SCOPE,
            });
          },
        }),
        revoke: (t: string, done: () => void) => {
          state.revoked.push(t);
          done();
        },
      },
    },
  };
  let n = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const auth = (init.headers as Record<string, string>).Authorization;
      state.requests.push(`${init.method ?? 'GET'} ${auth}`);
      if (state.rejectTokens > 0 && auth === `Bearer tok${state.tokens - state.rejectTokens + 1}`) {
        state.rejectTokens--;
        return new Response('', { status: 401 });
      }
      const u = new URL(url);
      const json = (v: unknown) => new Response(JSON.stringify(v), { status: 200 });
      if (u.pathname === '/drive/v3/files' && !init.method) {
        const found = files.filter((f) => u.searchParams.get('q')!.includes(`'${f.name}'`));
        return json({ files: found.map(({ id, modifiedTime }) => ({ id, modifiedTime })) });
      }
      if (u.pathname === '/upload/drive/v3/files' && init.method === 'POST') {
        const text = String(init.body);
        const meta = JSON.parse(text.split('\r\n\r\n')[1]!.split('\r\n')[0]!);
        expect(meta.parents).toEqual(['appDataFolder']);
        const body = text.split('\r\n\r\n')[2]!.split('\r\n--')[0]!;
        const f = { id: `f${++n}`, name: meta.name, body, modifiedTime: `2026-12-1${n}T10:00:00Z` };
        files.push(f);
        return json({ id: f.id, modifiedTime: f.modifiedTime });
      }
      const id = u.pathname.split('/').pop()!;
      const file = files.find((f) => f.id === id);
      if (u.pathname.startsWith('/upload') && init.method === 'PATCH' && file) {
        file.body = String(init.body);
        file.modifiedTime = `2026-12-2${++n}T10:00:00Z`;
        return json({ id, modifiedTime: file.modifiedTime });
      }
      if (u.searchParams.get('alt') === 'media' && file) return new Response(file.body);
      return new Response('', { status: 404 });
    }),
  );
  return { files, state };
}

beforeEach(() => localStorage.clear());
afterEach(async () => {
  vi.unstubAllGlobals();
  delete (window as unknown as { google?: unknown }).google;
  // clear the in-memory token between tests
  localStorage.clear();
});

const failure = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e as DriveError;
  }
  throw new Error('expected a failure');
};

describe('google drive backup', () => {
  it('connects and remembers the choice on this device', async () => {
    fakeGoogle();
    expect(isDriveConnected()).toBe(false);
    await connectDrive();
    expect(isDriveConnected()).toBe(true);
  });

  it('creates the file in the app folder, then updates it instead of adding a second one', async () => {
    const { files } = fakeGoogle();
    await connectDrive();
    await uploadBackup('{"v":1}');
    expect(files).toHaveLength(1);
    expect(files[0]!.name).toBe(BACKUP_NAME);
    expect(files[0]!.body).toBe('{"v":1}');
    const when = await uploadBackup('{"v":2}');
    expect(files).toHaveLength(1);
    expect(files[0]!.body).toBe('{"v":2}');
    expect(lastDriveBackup()).toBe(when);
  });

  it('downloads what was saved, and reports when nothing is there', async () => {
    fakeGoogle();
    await connectDrive();
    expect(await downloadBackup()).toBeUndefined();
    await uploadBackup('{"hello":"ก"}');
    expect((await downloadBackup())!.text).toBe('{"hello":"ก"}');
  });

  it('reuses the token while it is valid', async () => {
    const { state } = fakeGoogle();
    await connectDrive();
    const after = state.tokens;
    await uploadBackup('{}');
    await downloadBackup();
    expect(state.tokens).toBe(after);
  });

  it('asks for a new token once when Drive says it expired', async () => {
    const { state, files } = fakeGoogle();
    await connectDrive(); // tok1
    state.rejectTokens = 1; // the next request with the current token gets a 401
    await uploadBackup('{}');
    expect(state.tokens).toBe(2);
    expect(files).toHaveLength(1);
  });

  it('is cancelled, not failed, when the popup is closed', async () => {
    fakeGoogle({ popupError: 'popup_closed' });
    expect((await failure(connectDrive())).code).toBe('cancelled');
    expect(isDriveConnected()).toBe(false);
  });

  it('is denied when access is refused or the scope is not granted', async () => {
    fakeGoogle({ error: 'access_denied' });
    expect((await failure(connectDrive())).code).toBe('denied');
    fakeGoogle({ scope: 'openid' });
    expect((await failure(connectDrive())).code).toBe('denied');
    expect(isDriveConnected()).toBe(false);
  });

  it('disconnects: revokes access, forgets the choice and the last backup time', async () => {
    const { state } = fakeGoogle();
    await connectDrive();
    await uploadBackup('{}');
    await disconnectDrive();
    expect(isDriveConnected()).toBe(false);
    expect(lastDriveBackup()).toBeUndefined();
    expect(state.revoked).toHaveLength(1);
  });
});
