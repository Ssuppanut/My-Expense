import { createContext, useContext } from 'react';
import type { Transaction } from '@/db/types';

export interface QuickAddApi {
  /** Open the sheet. Pass a transaction to edit it. */
  open: (tx?: Transaction) => void;
}

export const QuickAddContext = createContext<QuickAddApi>({ open: () => {} });

export function useQuickAdd(): QuickAddApi {
  return useContext(QuickAddContext);
}
