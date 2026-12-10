import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ChevronDown, Repeat } from 'lucide-react';
import { CategoryIcon } from '@/components/CategoryIcon';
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
import {
  useCategories,
  useCategoryUsage,
  useRecentTransactions,
  useSaveOnCategoryTap,
} from '@/hooks/useData';
import { titleSuggestions } from '@/lib/titles';
import { todayISO } from '@/lib/dates';
import { useTranslation } from 'react-i18next';
import { useLocale } from '@/hooks/useLocale';
import { currencyAffix } from '@/lib/money';
import { currencyDecimals } from '@/lib/locale';
import { cn } from '@/lib/utils';
import {
  applyKey,
  displayAmount,
  displayExpression,
  evaluateAmount,
  hasOperator,
  hundredthsToAmountInput,
  isOperator,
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
  const { t } = useTranslation();
  const categories = useCategories();
  const usage = useCategoryUsage();
  const saveOnTap = useSaveOnCategoryTap();

  const [amount, setAmount] = useState(editing ? hundredthsToAmountInput(editing.amount) : '');
  const [categoryId, setCategoryId] = useState<string | undefined>(editing?.categoryId);
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [title, setTitle] = useState(editing?.title ?? '');
  const [showAll, setShowAll] = useState(false);
  // When editing, the category shows as a chip; tapping it opens the grid.
  const [pickCategory, setPickCategory] = useState(!editing);
  const [titleFocused, setTitleFocused] = useState(false);
  const recent = useRecentTransactions();
  const suggestions = useMemo(
    () => (recent && titleFocused ? titleSuggestions(recent, title) : []),
    [recent, title, titleFocused],
  );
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

  const { currency } = useLocale();
  const decimals = currencyDecimals(currency);
  const affix = currencyAffix();
  const satang = evaluateAmount(amount, decimals) ?? 0;
  // A calculation such as "65+35" is shown with its result; the main button resolves it first.
  const calculating = hasOperator(amount);
  const canSave = satang > 0 && !!categoryId && !saving;
  const withSymbol = (text: string) =>
    affix.before ? `${affix.symbol}${text}` : `${text} ${affix.symbol}`;
  const resultText = satang > 0 ? withSymbol(displayAmount(hundredthsToAmountInput(satang))) : '?';

  const save = useCallback(
    async (catId: string | undefined = categoryId) => {
      if (satang <= 0 || !catId || saving) return;
      setSaving(true);
      try {
        if (editing) {
          const before = editing;
          await updateTransaction(editing.id, { amount: satang, categoryId: catId, date, title });
          onOpenChange(false);
          toast.success(t('quickAdd.updated'), {
            duration: 5000,
            action: { label: t('common.undo'), onClick: () => void restoreTransaction(before) },
          });
        } else {
          const tx = await addTransaction({ amount: satang, categoryId: catId, date, title });
          onOpenChange(false);
          toast.success(t('quickAdd.saved'), {
            duration: 5000,
            action: { label: t('common.undo'), onClick: () => void deleteTransaction(tx.id) },
          });
        }
      } catch (e) {
        console.error(e);
        toast.error(t('quickAdd.saveFailed'));
        setSaving(false);
      }
    },
    [categoryId, satang, saving, editing, date, title, onOpenChange, t],
  );

  const onKey = useCallback(
    (k: KeypadKey) => setAmount((v) => applyKey(v, k, decimals)),
    [decimals],
  );

  /** Replace a calculation by its result so it can be edited further or saved. */
  const resolve = useCallback(() => {
    if (satang > 0) setAmount(hundredthsToAmountInput(satang));
  }, [satang]);

  // Physical keyboard support while the title field is not focused.
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) onKey(e.key as KeypadKey);
      else if (e.key === '.' || e.key === ',') onKey('.');
      else if (e.key === 'Backspace') onKey('back');
      else if (isOperator(e.key)) onKey(e.key);
      else if (e.key === 'x' || e.key === 'X') onKey('*');
      else if (e.key === '=' || (e.key === 'Enter' && calculating)) resolve();
      else if (e.key === 'Enter' && canSave) void save();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onKey, canSave, save, calculating, resolve]);

  const onSelectCategory = (c: Category) => {
    setCategoryId(c.id);
    if (editing) setPickCategory(false);
    if (!editing && saveOnTap && satang > 0) void save(c.id);
  };

  const selectedCategory = categories?.find((c) => c.id === categoryId);

  return (
    <Drawer open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <DrawerContent aria-describedby="quick-add-desc">
        <div className="flex min-h-0 flex-col gap-2.5 px-4 pt-2 pb-3">
          <div className="flex items-center justify-between gap-2">
            <DrawerTitle>{editing ? t('quickAdd.titleEdit') : t('quickAdd.titleNew')}</DrawerTitle>
            {editing?.source === 'recurring' && (
              <Repeat
                className="size-4 text-muted-foreground"
                aria-label={t('transactions.recurring')}
              />
            )}
          </div>
          <DrawerDescription id="quick-add-desc" className="sr-only">
            {t('quickAdd.description')}
          </DrawerDescription>

          <output
            aria-live="polite"
            aria-label={t('quickAdd.amount')}
            data-testid="amount-display"
            className={cn(
              'block shrink-0 truncate text-center font-bold tabular',
              calculating ? 'text-2xl' : amount.length > 9 ? 'text-3xl' : 'text-4xl',
              amount === '' && 'text-muted-foreground',
            )}
          >
            {calculating ? (
              <>
                {displayExpression(amount)}
                <span className="text-muted-foreground"> = {resultText}</span>
              </>
            ) : [...amount].some(isOperator) ? (
              displayExpression(amount)
            ) : (
              withSymbol(displayAmount(amount))
            )}
          </output>

          <DateChips value={date} onChange={setDate} />

          <div className="shrink-0">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onFocus={() => setTitleFocused(true)}
              onBlur={() => setTitleFocused(false)}
              placeholder={t('quickAdd.titlePlaceholder')}
              aria-label={t('quickAdd.titleLabel')}
              maxLength={200}
              enterKeyHint="done"
              autoComplete="off"
            />
            {suggestions.length > 0 && (
              <ul
                aria-label={t('quickAdd.suggestions')}
                className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1"
              >
                {suggestions.map((sg) => (
                  <li key={sg.title} className="shrink-0">
                    <button
                      type="button"
                      // Keep focus in the field so the list does not vanish before the click.
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setTitle(sg.title);
                        if (categories?.some((c) => c.id === sg.categoryId && !c.archived)) {
                          setCategoryId(sg.categoryId);
                        }
                        setTitleFocused(false);
                      }}
                      className="max-w-56 truncate rounded-full bg-secondary px-3 py-1.5 text-sm hover:bg-accent"
                    >
                      {sg.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="-mx-1 min-h-0 shrink overflow-y-auto px-1">
            {!pickCategory && selectedCategory ? (
              <button
                type="button"
                onClick={() => setPickCategory(true)}
                aria-label={t('quickAdd.changeCategory', { name: selectedCategory.name })}
                className="inline-flex max-w-full items-center gap-2 rounded-full bg-secondary py-1 pr-3 pl-1 text-sm font-medium hover:bg-accent"
              >
                <CategoryIcon
                  icon={selectedCategory.icon}
                  color={selectedCategory.color}
                  size="sm"
                />
                <span className="truncate">{selectedCategory.name}</span>
                <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            ) : ranked ? (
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
                    {showAll ? t('common.close') : t('common.seeAll')}
                  </button>
                )}
              </>
            ) : (
              <div className="h-36" aria-hidden />
            )}
          </div>

          <Keypad onKey={onKey} decimals={decimals} />

          {calculating ? (
            <Button size="lg" disabled={satang <= 0} onClick={resolve} data-testid="calc-equals">
              = {resultText}
            </Button>
          ) : (
            <Button size="lg" disabled={!canSave} onClick={() => void save()}>
              {t('common.save')}
            </Button>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
