import { useEffect, useRef } from 'react';
import { CategoryIcon } from '@/components/CategoryIcon';
import type { Category } from '@/db/types';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/**
 * Two rows of large tiles that scroll sideways, so a name never wraps. Most used come first.
 * `data-vaul-no-drag` keeps a sideways swipe here from dragging the sheet.
 */
export function CategoryGrid({
  categories,
  selectedId,
  onSelect,
}: {
  categories: Category[];
  selectedId?: string;
  onSelect: (c: Category) => void;
}) {
  const { t } = useTranslation();
  const group = useRef<HTMLDivElement>(null);

  // Keep the chosen tile in view, for example after picking a suggested item name.
  useEffect(() => {
    group.current
      ?.querySelector('[aria-checked="true"]')
      ?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [selectedId]);

  return (
    <div
      ref={group}
      role="radiogroup"
      aria-label={t('quickAdd.category')}
      data-vaul-no-drag
      className="grid snap-x auto-cols-max grid-flow-col grid-rows-2 gap-1.5 overflow-x-auto overscroll-x-contain pb-1"
    >
      {categories.map((c) => {
        const selected = c.id === selectedId;
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onSelect(c)}
            className={cn(
              'flex min-h-[4.75rem] min-w-[4.5rem] snap-start flex-col items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-sm leading-tight whitespace-nowrap transition-colors',
              selected ? 'bg-primary font-semibold text-primary-foreground' : 'hover:bg-accent',
            )}
          >
            <CategoryIcon icon={c.icon} color={c.color} />
            <span>{c.name}</span>
          </button>
        );
      })}
    </div>
  );
}
