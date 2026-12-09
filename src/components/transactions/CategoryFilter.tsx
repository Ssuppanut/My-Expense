import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { CategoryIcon } from '@/components/CategoryIcon';
import { Button } from '@/components/ui/button';
import { ResponsivePopover } from '@/components/ui/responsive-menu';
import type { Category } from '@/db/types';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export function CategoryFilter({
  categories,
  selected,
  onChange,
}: {
  categories: Category[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const { t } = useTranslation();
  const desktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  const label =
    selected.length === 0
      ? t('transactions.allCategories')
      : selected.length === 1
        ? (categories.find((c) => c.id === selected[0])?.name ??
          t('transactions.categoriesSelected', { count: 1 }))
        : t('transactions.categoriesSelected', { count: selected.length });
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

  const name = (c: Category) => (
    <span className="min-w-0 flex-1 truncate">
      {c.name}
      {c.archived && <span className="text-muted-foreground"> ({t('common.archived')})</span>}
    </span>
  );

  return (
    <ResponsivePopover
      title={t('transactions.filterCategory')}
      open={open}
      onOpenChange={setOpen}
      align="end"
      popoverClassName="max-h-[60dvh] w-64 overflow-y-auto p-1"
      trigger={
        <button
          type="button"
          aria-label={t('transactions.filterCategoryValue', { value: label })}
          className={cn(
            'inline-flex h-11 max-w-[45%] shrink-0 items-center gap-1 rounded-lg border px-3 text-sm hover:bg-accent',
            selected.length > 0 && 'border-primary bg-secondary font-medium',
          )}
        >
          <span className="truncate">{label}</span>
          <ChevronDown className="size-4 shrink-0" aria-hidden />
        </button>
      }
      footer={
        <>
          <Button
            variant="outline"
            className="flex-1"
            disabled={selected.length === 0}
            onClick={() => onChange([])}
          >
            {t('transactions.clearFilters')}
          </Button>
          <Button className="flex-1" onClick={() => setOpen(false)}>
            {t('common.done')}
          </Button>
        </>
      }
    >
      {desktop ? (
        <>
          <ul role="listbox" aria-multiselectable aria-label={t('transactions.filterCategory')}>
            {categories.map((c) => {
              const on = selected.includes(c.id);
              return (
                <li key={c.id} role="option" aria-selected={on}>
                  <button
                    type="button"
                    onClick={() => toggle(c.id)}
                    className="flex min-h-11 w-full items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-accent"
                  >
                    <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                    {name(c)}
                    <Check className={cn('size-4', on ? 'opacity-100' : 'opacity-0')} aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="mt-1 h-11 w-full rounded-md text-sm text-muted-foreground hover:bg-accent"
            >
              {t('transactions.clearFilters')}
            </button>
          )}
        </>
      ) : (
        <div role="group" aria-label={t('transactions.filterCategory')} className="space-y-1">
          {categories.map((c) => {
            const on = selected.includes(c.id);
            return (
              <label
                key={c.id}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-accent"
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => toggle(c.id)}
                  className="size-5 shrink-0 accent-primary"
                />
                <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                {name(c)}
              </label>
            );
          })}
        </div>
      )}
    </ResponsivePopover>
  );
}
