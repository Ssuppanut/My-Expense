import { useSyncExternalStore } from 'react';

/** Same breakpoint as Tailwind `md`, where the side rail replaces the bottom tab bar. */
export const DESKTOP_QUERY = '(min-width: 768px)';

function subscribe(cb: () => void): () => void {
  if (typeof matchMedia !== 'function') return () => {};
  const mq = matchMedia(DESKTOP_QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

export function isDesktopNow(): boolean {
  return typeof matchMedia === 'function' && matchMedia(DESKTOP_QUERY).matches;
}

/** True at 768 px and wider. Read synchronously on the first render, so there is no flash. */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, isDesktopNow, () => false);
}
