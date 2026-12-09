import type { Category } from '@/db/types';
import { cn } from '@/lib/utils';

/** Small tag with a dot in the category color. Text stays in the regular colors for contrast. */
export function CategoryChip({
  category,
  className,
}: {
  category?: Pick<Category, 'name' | 'color'>;
  className?: string;
}) {
  if (!category) return null;
  return (
    <span
      className={cn(
        'inline-flex min-w-0 items-center gap-1 rounded-full border bg-muted/50 px-1.5 py-px text-xs leading-5 text-foreground/80',
        className,
      )}
    >
      <span
        aria-hidden
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: category.color }}
      />
      <span className="truncate">{category.name}</span>
    </span>
  );
}
