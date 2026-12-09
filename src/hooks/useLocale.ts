import { useSyncExternalStore } from 'react';
import { getLocaleState, subscribeLocale, type LocaleState } from '@/lib/settings';

/** Current language and currency settings plus what they resolve to. */
export function useLocale(): LocaleState {
  return useSyncExternalStore(subscribeLocale, getLocaleState, getLocaleState);
}
