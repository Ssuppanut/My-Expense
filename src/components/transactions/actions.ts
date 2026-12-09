import { toast } from 'sonner';
import { deleteTransaction, restoreTransaction } from '@/db/repo';
import { strings } from '@/lib/strings';

export async function deleteWithUndo(id: string): Promise<void> {
  const removed = await deleteTransaction(id);
  if (!removed) return;
  toast(strings.transactions.deleted, {
    duration: 5000,
    action: { label: strings.common.undo, onClick: () => void restoreTransaction(removed) },
  });
}
