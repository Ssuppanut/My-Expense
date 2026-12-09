import { useCallback, useMemo, useState } from 'react';
import type { Transaction } from '@/db/types';
import { QuickAddContext } from './context';
import { QuickAddSheet } from './QuickAddSheet';

export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | undefined>();
  // Bump a key so the sheet always starts fresh.
  const [session, setSession] = useState(0);

  const openSheet = useCallback((tx?: Transaction) => {
    setEditing(tx);
    setSession((s) => s + 1);
    setOpen(true);
  }, []);
  const api = useMemo(() => ({ open: openSheet }), [openSheet]);

  return (
    <QuickAddContext.Provider value={api}>
      {children}
      <QuickAddSheet key={session} open={open} onOpenChange={setOpen} editing={editing} />
    </QuickAddContext.Provider>
  );
}
