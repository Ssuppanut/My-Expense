import { toast } from 'sonner';
import { deleteTransaction, restoreTransaction } from '@/db/repo';
import { i18n } from '@/i18n';

export async function deleteWithUndo(id: string): Promise<void> {
  const removed = await deleteTransaction(id);
  if (!removed) return;
  toast(i18n.t('transactions.deleted'), {
    duration: 5000,
    action: { label: i18n.t('common.undo'), onClick: () => void restoreTransaction(removed) },
  });
}
