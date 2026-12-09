import { useEffect } from 'react';
import { toast } from 'sonner';
import { db } from '@/db/db';
import { runRecurring } from '@/db/recurring';
import { strings } from '@/lib/strings';

/** Run the recurring rule generator on app start and whenever the window regains focus. */
export function useRecurringRunner(): void {
  useEffect(() => {
    const run = () => {
      runRecurring(db)
        .then((created) => {
          if (created.length > 0) toast(strings.recurring.generated(created.length));
        })
        .catch((e: unknown) => console.error('recurring run failed', e));
    };
    run();
    const onVisible = () => document.visibilityState === 'visible' && run();
    window.addEventListener('focus', run);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', run);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
}
