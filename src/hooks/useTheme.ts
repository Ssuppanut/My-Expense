import { useCallback, useSyncExternalStore } from 'react';

export type ThemePref = 'light' | 'dark' | 'system';
const KEY = 'theme';
const listeners = new Set<() => void>();

function readPref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

function systemDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveTheme(pref: ThemePref, sysDark: boolean): 'light' | 'dark' {
  return pref === 'system' ? (sysDark ? 'dark' : 'light') : pref;
}

function apply(): void {
  const dark = resolveTheme(readPref(), systemDark()) === 'dark';
  document.documentElement.classList.toggle('dark', dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', dark ? '#070707' : '#f4f4f4');
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
  const onChange = () => {
    apply();
    cb();
  };
  mq?.addEventListener('change', onChange);
  return () => {
    listeners.delete(cb);
    mq?.removeEventListener('change', onChange);
  };
}

const snapshot = () => `${readPref()}|${systemDark() ? 1 : 0}`;

export function useTheme() {
  const snap = useSyncExternalStore(subscribe, snapshot, () => 'system|0');
  const [pref, sys] = snap.split('|') as [ThemePref, string];
  const setTheme = useCallback((next: ThemePref) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage unavailable */
    }
    apply();
    listeners.forEach((l) => l());
  }, []);
  return { theme: pref, resolved: resolveTheme(pref, sys === '1'), setTheme };
}
