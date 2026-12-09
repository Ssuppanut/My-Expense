import { CategoryIcon } from '@/components/CategoryIcon';
import type { Category } from '@/db/types';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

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
  return (
    <div role="radiogroup" aria-label={t('quickAdd.category')} className="grid grid-cols-4 gap-1.5">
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
              'flex min-h-[3.75rem] flex-col items-center justify-center gap-1 rounded-lg border-2 px-1 py-1 text-xs leading-tight transition-colors',
              selected
                ? 'border-primary bg-secondary font-semibold'
                : 'border-transparent hover:bg-accent',
            )}
          >
            <CategoryIcon icon={c.icon} color={c.color} size="sm" />
            <span className="line-clamp-2 w-full text-center break-words">{c.name}</span>
          </button>
        );
      })}
    </div>
  );
}
