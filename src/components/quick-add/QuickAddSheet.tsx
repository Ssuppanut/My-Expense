import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Repeat } from 'lucide-react';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Category, Transaction } from '@/db/types';
import {
  addTransaction,
  deleteTransaction,
  restoreTransaction,
  updateTransaction,
} from '@/db/repo';
import { useCategories, useCategoryUsage, useSaveOnCategoryTap } from '@/hooks/useData';
import { todayISO } from '@/lib/dates';
import { strings } from '@/lib/strings';
import { cn } from '@/lib/utils';
import {
  amountToSatang,
  applyKey,
  displayAmount,
  satangToAmountInput,
  type KeypadKey,
} from './amount-input';
import { Keypad } from './Keypad';
import { CategoryGrid } from './CategoryGrid';
import { DateChips } from './DateChips';

const TOP_N = 8;

/** Active categories ordered by usage (most used first), ties by manual order. */
export function rankCategories(categories: Category[], usage: Map<string, number>): Category[] {
  return categories
    .filter((c) => !c.archived)
    .sort((a, b) => (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0) || a.order - b.order);
}

export function QuickAddSheet({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing?: Transaction;
}) {
  const categories = useCategories();
  const usage = useCategoryUsage();
  const saveOnTap = useSaveOnCategoryTap();

  const [amount, setAmount] = useState(editing ? satangToAmountInput(editing.amount) : '');
  const [categoryId, setCategoryId] = useState<string | undefined>(editing?.categoryId);
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [note, setNote] = useState(editing?.note ?? '');
  const [showAll, setShowAll] = useState(false);
  const [saving, setSaving] = useState(false);

  // Freeze usage for the sheet session so tiles do not jump around while open.
  const [frozenUsage, setFrozenUsage] = useState<Map<string, number> | undefined>();
  if (!frozenUsage && usage) setFrozenUsage(usage);
  const ranked = useMemo(
    () => (categories && frozenUsage ? rankCategories(categories, frozenUsage) : undefined),
    [categories, frozenUsage],
  );

  const visible = useMemo(() => {
    if (!ranked) return [];
    const list = showAll ? ranked : ranked.slice(0, TOP_N);
    const current = categories?.find((c) => c.id === categoryId);
    if (current && !list.some((c) => c.id === current.id)) return [...list, current];
    return list;
  }, [ranked, showAll, categories, categoryId]);

  const satang = amountToSatang(amount);
  const canSave = satang > 0 && !!categoryId && !saving;

  const save = useCallback(
    async (catId: string | undefined = categoryId) => {
      if (satang <= 0 || !catId || saving) return;
      setSaving(true);
      try {
        if (editing) {
          const before = editing;
          await updateTransaction(editing.id, { amount: satang, categoryId: catId, date, note });
          onOpenChange(false);
          toast.success(strings.quickAdd.updated, {
            duration: 5000,
            action: { label: strings.common.undo, onClick: () => void restoreTransaction(before) },
          });
        } else {
          const tx = await addTransaction({ amount: satang, categoryId: catId, date, note });
          onOpenChange(false);
          toast.success(strings.quickAdd.saved, {
            duration: 5000,
            action: { label: strings.common.undo, onClick: () => void deleteTransaction(tx.id) },
          });
        }
      } catch (e) {
        console.error(e);
        toast.error(strings.quickAdd.saveFailed);
        setSaving(false);
      }
    },
    [categoryId, satang, saving, editing, date, note, onOpenChange],
  );

  const onKey = useCallback((k: KeypadKey) => setAmount((v) => applyKey(v, k)), []);

  // Physical keyboard support while the note field is not focused.
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
      if (/^[0-9.]$/.test(e.key)) onKey(e.key as KeypadKey);
      else if (e.key === 'Backspace') onKey('back');
      else if (e.key === 'Enter' && canSave) void save();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onKey, canSave, save]);

  const onSelectCategory = (c: Category) => {
    setCategoryId(c.id);
    if (!editing && saveOnTap && satang > 0) void save(c.id);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <DrawerContent aria-describedby="quick-add-desc">
        <div className="flex min-h-0 flex-col gap-2.5 px-4 pt-2 pb-3">
          <div className="flex items-center justify-between gap-2">
            <DrawerTitle>
              {editing ? strings.quickAdd.titleEdit : strings.quickAdd.titleNew}
            </DrawerTitle>
            {editing?.source === 'recurring' && (
              <Repeat
                className="size-4 text-muted-foreground"
                aria-label={strings.transactions.recurring}
              />
            )}
          </div>
          <DrawerDescription id="quick-add-desc" className="sr-only">
            {strings.quickAdd.description}
          </DrawerDescription>

          <output
            aria-live="polite"
            aria-label={strings.quickAdd.amount}
            data-testid="amount-display"
            className={cn(
              'block shrink-0 truncate text-center text-4xl font-bold tabular',
              amount === '' && 'text-muted-foreground',
            )}
          >
            ฿{displayAmount(amount)}
          </output>

          <DateChips value={date} onChange={setDate} />

          <div className="-mx-1 min-h-0 shrink overflow-y-auto px-1">
            {ranked ? (
              <>
                <CategoryGrid
                  categories={visible}
                  selectedId={categoryId}
                  onSelect={onSelectCategory}
                />
                {ranked.length > TOP_N && (
                  <button
                    type="button"
                    onClick={() => setShowAll((s) => !s)}
                    className="h-9 w-full text-sm text-muted-foreground underline-offset-4 hover:underline"
                  >
                    {showAll ? strings.common.close : strings.common.seeAll}
                  </button>
                )}
              </>
            ) : (
              <div className="h-36" aria-hidden />
            )}

            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={strings.quickAdd.notePlaceholder}
              aria-label={strings.quickAdd.note}
              maxLength={200}
              enterKeyHint="done"
              className="mt-2.5"
            />
          </div>

          <Keypad onKey={onKey} />

          <Button size="lg" disabled={!canSave} onClick={() => void save()}>
            {strings.common.save}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
