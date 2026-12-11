/**
 * Optional backup copy in the user's own Google Drive, in the app's private folder
 * (`appDataFolder`). The app can see only that folder, never other Drive files.
 * The local database stays the main store; nothing here runs unless the user connects.
 *
 * Uses Google Identity Services (token model, no server). The access token lives in memory
 * only and lasts about an hour, so a Google popup may open again for a later action.
 */

/** Public OAuth client ID of the web app (not a secret). It only works on its registered origins. */
export const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ??
  '99147703170-tk0d0ss74plv89sq74vgmamrerekk0j7.apps.googleusercontent.com';

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
export const BACKUP_NAME = 'my-expense-backup.json';
const GIS_URL = 'https://accounts.google.com/gsi/client';
const CONNECTED_KEY = 'googleDriveConnected';
const LAST_KEY = 'googleDriveLastBackup';

export type DriveErrorCode = 'cancelled' | 'denied' | 'offline' | 'unavailable' | 'failed';

export class DriveError extends Error {
  constructor(
    public code: DriveErrorCode,
    detail?: string,
  ) {
    super(detail ? `${code}: ${detail}` : code);
  }
}

/* ---------- what the user chose (stored on this device only) ---------- */

export function isDriveConnected(): boolean {
  try {
    return localStorage.getItem(CONNECTED_KEY) === '1';
  } catch {
    return false;
  }
}

function setConnected(on: boolean): void {
  try {
    if (on) localStorage.setItem(CONNECTED_KEY, '1');
    else {
      localStorage.removeItem(CONNECTED_KEY);
      localStorage.removeItem(LAST_KEY);
    }
  } catch {
    /* storage unavailable: the choice just does not persist */
  }
  listeners.forEach((l) => l());
}

/** ISO time of the last backup this device wrote to Drive. */
export function lastDriveBackup(): string | undefined {
  try {
    return localStorage.getItem(LAST_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

const listeners = new Set<() => void>();
export function subscribeDrive(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/* ---------- Google Identity Services ---------- */

interface TokenResponse {
  access_token?: string;
  expires_in?: number | string;
  scope?: string;
  error?: string;
}
interface TokenClient {
  requestAccessToken(config?: { prompt?: string }): void;
}
interface Gis {
  accounts: {
    oauth2: {
      initTokenClient(config: {
        client_id: string;
        scope: string;
        callback: (r: TokenResponse) => void;
        error_callback?: (e: { type?: string; message?: string }) => void;
      }): TokenClient;
      revoke(token: string, done?: () => void): void;
    };
  };
}
const gis = (): Gis | undefined => (window as unknown as { google?: Gis }).google;

let scriptPromise: Promise<void> | undefined;
function loadGis(): Promise<void> {
  if (gis()) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = GIS_URL;
    s.async = true;
    s.onload = () => (gis() ? resolve() : reject(new DriveError('unavailable')));
    s.onerror = () => {
      s.remove();
      reject(new DriveError(navigator.onLine === false ? 'offline' : 'unavailable'));
    };
    document.head.appendChild(s);
  }).catch((e: unknown) => {
    scriptPromise = undefined; // allow a retry
    throw e;
  });
  return scriptPromise;
}

let cached: { token: string; expiresAt: number } | undefined;

/** Ask Google for an access token. Must run from a click so the popup is allowed. */
async function getToken(forceNew = false): Promise<string> {
  if (!forceNew && cached && cached.expiresAt - 60_000 > Date.now()) return cached.token;
  await loadGis();
  const g = gis()!;
  const result = await new Promise<TokenResponse>((resolve, reject) => {
    const client = g.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: DRIVE_SCOPE,
      callback: resolve,
      error_callback: (e) =>
        reject(
          e.type === 'popup_closed' || e.type === 'popup_failed_to_open'
            ? new DriveError('cancelled', e.type)
            : new DriveError('failed', e.type ?? e.message),
        ),
    });
    client.requestAccessToken({ prompt: '' });
  });
  if (result.error) {
    throw new DriveError(result.error === 'access_denied' ? 'denied' : 'failed', result.error);
  }
  if (!result.access_token || !result.scope?.split(' ').includes(DRIVE_SCOPE)) {
    throw new DriveError('denied', 'scope not granted');
  }
  cached = {
    token: result.access_token,
    expiresAt: Date.now() + Number(result.expires_in ?? 3600) * 1000,
  };
  return cached.token;
}

/* ---------- Drive requests ---------- */

async function drive(url: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const token = await getToken();
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new DriveError(navigator.onLine === false ? 'offline' : 'failed', 'network');
  }
  if (res.status === 401 && retry) {
    cached = undefined;
    return drive(url, init, false);
  }
  if (res.status === 401 || res.status === 403) throw new DriveError('denied', String(res.status));
  if (!res.ok) throw new DriveError('failed', String(res.status));
  return res;
}

interface DriveFile {
  id: string;
  modifiedTime?: string;
}

async function findBackup(): Promise<DriveFile | undefined> {
  const q = encodeURIComponent(`name='${BACKUP_NAME}' and trashed=false`);
  const res = await drive(
    `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}` +
      `&orderBy=modifiedTime%20desc&pageSize=1&fields=files(id,modifiedTime)`,
  );
  const body = (await res.json()) as { files?: DriveFile[] };
  return body.files?.[0];
}

/** Sign in (once) and remember the choice. Needs a click. */
export async function connectDrive(): Promise<void> {
  await getToken(true);
  setConnected(true);
}

/** Forget the connection and revoke the app's access. The copy on Drive is left in place. */
export async function disconnectDrive(): Promise<void> {
  const token = cached?.token;
  cached = undefined;
  setConnected(false);
  if (token && gis()) {
    await new Promise<void>((done) => gis()!.accounts.oauth2.revoke(token, done));
  }
}

/** Write the backup JSON to Drive, replacing the previous copy. Returns the Drive time. */
export async function uploadBackup(json: string): Promise<string> {
  const existing = await findBackup();
  let res: Response;
  if (existing) {
    res = await drive(
      `https://www.googleapis.com/upload/drive/v3/files/${existing.id}?uploadType=media&fields=id,modifiedTime`,
      { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: json },
    );
  } else {
    const boundary = `b${Math.random().toString(36).slice(2)}`;
    const meta = JSON.stringify({ name: BACKUP_NAME, parents: ['appDataFolder'] });
    const body =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n` +
      `--${boundary}\r\nContent-Type: application/json\r\n\r\n${json}\r\n--${boundary}--`;
    res = await drive(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime',
      {
        method: 'POST',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body,
      },
    );
  }
  const saved = (await res.json()) as DriveFile;
  const when = saved.modifiedTime ?? new Date().toISOString();
  try {
    localStorage.setItem(LAST_KEY, when);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
  return when;
}

/** The backup JSON text on Drive, or undefined when there is none. */
export async function downloadBackup(): Promise<{ text: string; modified?: string } | undefined> {
  const file = await findBackup();
  if (!file) return undefined;
  const res = await drive(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`);
  return { text: await res.text(), modified: file.modifiedTime };
}
