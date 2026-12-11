/**
 * The first-run choice is stored on this device (like language and currency), so clearing
 * the data later does not bring the welcome screen back.
 */
const KEY = 'welcomeDone';
const listeners = new Set<() => void>();

export function isWelcomeDone(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return true; // no storage: do not block the app behind a screen that cannot be remembered
  }
}

export function markWelcomeDone(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function subscribeWelcome(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
