import { useRef, useState } from 'react';
import { MoreVertical, Pencil, Repeat, Trash2, Upload } from 'lucide-react';
import { CategoryIcon } from '@/components/CategoryIcon';
import { CategoryChip } from '@/components/CategoryChip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Category, Transaction } from '@/db/types';
import { formatMoney } from '@/lib/money';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { deleteWithUndo } from './actions';

const SWIPE_DELETE_PX = 96;

export function TransactionRow({
  tx,
  category,
  onEdit,
  subtitle,
  swipeable = true,
}: {
  tx: Transaction;
  category?: Category;
  onEdit: (tx: Transaction) => void;
  /** Shown next to the category chip, for example the date on the dashboard. */
  subtitle?: string;
  swipeable?: boolean;
}) {
  const { t } = useTranslation();
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; active: boolean; moved: boolean } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!swipeable || e.pointerType === 'mouse') return;
    drag.current = { x: e.clientX, y: e.clientY, active: false, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (!d.active) {
      if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) {
        d.active = true;
        setDragging(true);
      } else if (Math.abs(my) > 8) {
        drag.current = null;
        return;
      } else return;
    }
    d.moved = true;
    setDx(Math.min(0, mx));
  };
  const onPointerEnd = () => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (d?.active && dx <= -SWIPE_DELETE_PX) {
      setDx(-400);
      void deleteWithUndo(tx.id);
      return;
    }
    setDx(0);
    if (d?.moved) {
      // Swallow the click that follows a drag.
      const stop = (ev: Event) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      window.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0);
    }
  };

  const name = category?.name ?? '?';
  const heading = tx.title || name;
  const amount = formatMoney(tx.amount);
  const label = t('transactions.rowLabel', { title: heading, category: name, amount });

  return (
    <li className="relative overflow-hidden">
      <div
        aria-hidden
        className={cn(
          'absolute inset-0 flex items-center justify-end bg-destructive px-5 text-white transition-opacity',
          dx < 0 ? 'opacity-100' : 'opacity-0',
        )}
      >
        <Trash2 className="size-5" />
      </div>
      <div
        className="relative flex items-center bg-card"
        style={{
          transform: dx ? `translateX(${dx}px)` : undefined,
          transition: dragging ? 'none' : 'transform 150ms ease-out',
          touchAction: 'pan-y',
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <button
          type="button"
          onClick={() => onEdit(tx)}
          aria-label={t('common.editItem', { name: label })}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pr-1 pl-4 text-left hover:bg-accent/50"
        >
          <CategoryIcon icon={category?.icon ?? 'ellipsis'} color={category?.color ?? '#64748B'} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{heading}</span>
            <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <CategoryChip category={category && { name, color: category.color }} />
              {subtitle && <span className="shrink-0">{subtitle}</span>}
              {tx.source === 'recurring' && (
                <Repeat
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-label={t('transactions.recurring')}
                />
              )}
              {tx.source === 'import' && (
                <Upload
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-label={t('transactions.imported')}
                />
              )}
            </span>
          </span>
          <span className="shrink-0 font-semibold tabular">{amount}</span>
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={t('common.optionsFor', { name: label })}
            className="mr-1 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent"
          >
            <MoreVertical className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onEdit(tx)}>
              <Pencil /> {t('common.edit')}
            </DropdownMenuItem>
            <DropdownMenuItem destructive onSelect={() => void deleteWithUndo(tx.id)}>
              <Trash2 /> {t('common.delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}
