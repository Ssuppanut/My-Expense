import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import type { Category } from '@/db/types';
import {
  categoryUsageCount,
  deleteCategory,
  moveAndDeleteCategory,
  updateCategory,
} from '@/db/repo';
import { useTranslation } from 'react-i18next';

function errorKey(e: unknown): string {
  return e instanceof Error && e.message === 'LAST_ACTIVE_CATEGORY'
    ? 'categories.lastActive'
    : 'common.error';
}

export function DeleteCategoryDialog({
  category,
  categories,
  onOpenChange,
}: {
  category: Category;
  categories: Category[];
  onOpenChange: (o: boolean) => void;
}) {
  const { t } = useTranslation();
  const usage = useLiveQuery(() => categoryUsageCount(category.id), [category.id]);
  const targets = categories.filter((c) => c.id !== category.id && !c.archived);
  const [target, setTarget] = useState(targets[0]?.id ?? '');
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>, msg: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(msg);
      onOpenChange(false);
    } catch (e) {
      toast.error(t(errorKey(e)));
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('categories.deleteTitle', { name: category.name })}</DialogTitle>
          <DialogDescription>
            {usage === undefined
              ? t('common.loading')
              : usage === 0
                ? t('categories.deleteUnused')
                : t('categories.deleteUsed', { count: usage })}
          </DialogDescription>
        </DialogHeader>

        {usage !== undefined && usage > 0 && targets.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="move-target">{t('categories.moveTo')}</Label>
            <NativeSelect
              id="move-target"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            >
              {targets.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          {usage === 0 && (
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => void run(() => deleteCategory(category.id), t('categories.deleted'))}
            >
              {t('common.delete')}
            </Button>
          )}
          {usage !== undefined && usage > 0 && (
            <>
              {!category.archived && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () => updateCategory(category.id, { archived: true }),
                      t('categories.archivedToast'),
                    )
                  }
                >
                  {t('categories.archive')}
                </Button>
              )}
              <Button
                variant="destructive"
                disabled={busy || !target}
                onClick={() =>
                  void run(
                    () => moveAndDeleteCategory(category.id, target),
                    t('categories.deleted'),
                  )
                }
              >
                {t('categories.moveAndDelete')}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
