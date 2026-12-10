import { useEffect, useRef } from 'react';
import { CategoryIcon } from '@/components/CategoryIcon';
import type { Category } from '@/db/types';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/**
 * Two rows of equal-width tiles (one row on short screens) that scroll sideways. A name wraps between words, up to 2 lines. Most used come first.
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
      className="grid snap-x auto-cols-[max(5.5rem,24%)] grid-flow-col grid-rows-2 [@media(max-height:700px)]:grid-rows-1 gap-1 overflow-x-auto overscroll-x-contain pb-1"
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
              'flex min-h-[4.5rem] snap-start flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-0.5 text-[13px] leading-tight transition-colors',
              selected ? 'bg-primary font-semibold text-primary-foreground' : 'hover:bg-accent',
            )}
          >
            <CategoryIcon icon={c.icon} color={c.color} />
            {/* Wraps between words (normal word breaking, also for Thai), at most 2 lines. */}
            <span className="line-clamp-2 w-full text-center [overflow-wrap:normal]">{c.name}</span>
          </button>
        );
      })}
    </div>
  );
}
