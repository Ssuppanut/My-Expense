import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { currentMonth, isValidMonth } from '@/lib/dates';

/** Month selection stored in the URL (?month=YYYY-MM) so it survives navigation and reloads. */
export function useMonthParam(): [string, (m: string) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get('month');
  const month = raw && isValidMonth(raw) ? raw : currentMonth();
  const setMonth = useCallback(
    (m: string) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (m === currentMonth()) next.delete('month');
          else next.set('month', m);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );
  return [month, setMonth];
}
