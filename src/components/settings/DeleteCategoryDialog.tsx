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
import { strings } from '@/lib/strings';

function errorMessage(e: unknown): string {
  return e instanceof Error && e.message === 'LAST_ACTIVE_CATEGORY'
    ? strings.categories.lastActive
    : strings.common.error;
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
      toast.error(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{strings.categories.deleteTitle(category.name)}</DialogTitle>
          <DialogDescription>
            {usage === undefined
              ? strings.common.loading
              : usage === 0
                ? strings.categories.deleteUnused
                : strings.categories.deleteUsed(usage)}
          </DialogDescription>
        </DialogHeader>

        {usage !== undefined && usage > 0 && targets.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="move-target">{strings.categories.moveTo}</Label>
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
            {strings.common.cancel}
          </Button>
          {usage === 0 && (
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() =>
                void run(() => deleteCategory(category.id), strings.categories.deleted)
              }
            >
              {strings.common.delete}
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
                      strings.categories.archivedToast,
                    )
                  }
                >
                  {strings.categories.archive}
                </Button>
              )}
              <Button
                variant="destructive"
                disabled={busy || !target}
                onClick={() =>
                  void run(
                    () => moveAndDeleteCategory(category.id, target),
                    strings.categories.deleted,
                  )
                }
              >
                {strings.categories.moveAndDelete}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
