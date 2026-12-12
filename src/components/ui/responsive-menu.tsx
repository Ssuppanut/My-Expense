import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Dialog as SheetPrimitive } from 'radix-ui';
import { Drawer as DrawerPrimitive } from 'vaul';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { cn } from '@/lib/utils';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from './drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

export interface MenuAction {
  key: string;
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  destructive?: boolean;
}

/**
 * Desktop: a dropdown menu. Mobile: a bottom sheet with a title and large rows.
 *
 * The action sheet is a plain dialog on purpose, not a draggable drawer: a drawer watches every
 * touch for a drag (and on iPhone also pins the page and intercepts touches), which could leave a
 * tap on a row without effect. Close it by choosing a row or tapping outside.
 */
export function ResponsiveMenu({
  title,
  trigger,
  actions,
}: {
  title: string;
  trigger: ReactElement;
  actions: MenuAction[];
}) {
  const desktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  // The chosen action runs once the sheet is gone, so a dialog it opens keeps the focus.
  const chosen = useRef<(() => void) | null>(null);

  if (desktop) {
    return (
      // Not modal: the rest of the page is not hidden from assistive technology meanwhile.
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {actions.map(({ key, label, icon: Icon, onSelect, destructive }) => (
            <DropdownMenuItem key={key} destructive={destructive} onSelect={onSelect}>
              {Icon && <Icon />} {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <SheetPrimitive.Root open={open} onOpenChange={setOpen}>
      <SheetPrimitive.Trigger asChild>{trigger}</SheetPrimitive.Trigger>
      <SheetPrimitive.Portal>
        <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <SheetPrimitive.Content
          aria-describedby={undefined}
          data-testid="menu-sheet"
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[96dvh] w-full max-w-[640px] flex-col overflow-y-auto rounded-t-2xl bg-card pb-[env(safe-area-inset-bottom)] outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom"
          // Focus the sheet itself, not the first row.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            if (e.target instanceof HTMLElement) e.target.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={() => {
            const run = chosen.current;
            chosen.current = null;
            // After focus is back on the button that opened the sheet.
            if (run) setTimeout(run, 0);
          }}
        >
          <div className="px-4 pt-4 pb-2">
            <SheetPrimitive.Title className="truncate text-base font-semibold">
              {title}
            </SheetPrimitive.Title>
          </div>
          <div className="flex flex-col gap-1 px-2 pb-4">
            {actions.map(({ key, label, icon: Icon, onSelect, destructive }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  chosen.current = onSelect;
                  setOpen(false);
                }}
                className={cn(
                  'flex min-h-12 w-full touch-manipulation items-center gap-3 rounded-lg px-3 text-left text-base hover:bg-accent active:bg-accent',
                  destructive && 'text-destructive',
                )}
              >
                {Icon && <Icon className="size-5 shrink-0" aria-hidden />}
                {label}
              </button>
            ))}
          </div>
        </SheetPrimitive.Content>
      </SheetPrimitive.Portal>
    </SheetPrimitive.Root>
  );
}

/** Desktop: a popover next to the trigger. Mobile: a bottom sheet with a title. */
export function ResponsivePopover({
  title,
  description,
  trigger,
  open,
  onOpenChange,
  children,
  footer,
  popoverClassName,
  align = 'center',
}: {
  title: string;
  description?: string;
  trigger: ReactElement;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  /** Mobile only: buttons pinned under the content. */
  footer?: ReactNode;
  popoverClassName?: string;
  align?: 'start' | 'center' | 'end';
}) {
  const desktop = useIsDesktop();
  if (desktop) {
    return (
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent align={align} aria-label={title} className={popoverClassName}>
          {children}
        </PopoverContent>
      </Popover>
    );
  }
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerPrimitive.Trigger asChild>{trigger}</DrawerPrimitive.Trigger>
      <DrawerContent
        data-testid="popover-sheet"
        {...(description ? {} : { 'aria-describedby': undefined })}
      >
        <div className="px-4 pt-3 pb-2">
          <DrawerTitle>{title}</DrawerTitle>
          {description && <DrawerDescription>{description}</DrawerDescription>}
        </div>
        <div className="min-h-0 overflow-y-auto px-4 pb-3">{children}</div>
        {footer && <div className="flex gap-2 px-4 pb-4">{footer}</div>}
      </DrawerContent>
    </Drawer>
  );
}
