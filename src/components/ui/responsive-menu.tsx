import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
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
 * Runs an action once the sheet has finished closing, so a confirm dialog it opens does not
 * fight the sheet for focus. Falls back to a timer when no close animation runs.
 */
function useAfterClose() {
  const pending = useRef<(() => void) | null>(null);
  const flush = () => {
    const fn = pending.current;
    pending.current = null;
    fn?.();
  };
  const schedule = (fn: () => void) => {
    pending.current = fn;
    setTimeout(flush, 450);
  };
  return { schedule, flush };
}

/** Desktop: a dropdown menu. Mobile: a bottom sheet with a title and large rows. */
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
  const after = useAfterClose();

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
    <Drawer
      open={open}
      onOpenChange={setOpen}
      onAnimationEnd={(o) => {
        if (!o) after.flush();
      }}
    >
      <DrawerPrimitive.Trigger asChild>{trigger}</DrawerPrimitive.Trigger>
      <DrawerContent aria-describedby={undefined} data-testid="menu-sheet">
        <div className="px-4 pt-3 pb-2">
          <DrawerTitle className="truncate">{title}</DrawerTitle>
        </div>
        <div className="flex flex-col gap-1 px-2 pb-4">
          {actions.map(({ key, label, icon: Icon, onSelect, destructive }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setOpen(false);
                after.schedule(onSelect);
              }}
              className={cn(
                'flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-base hover:bg-accent',
                destructive && 'text-destructive',
              )}
            >
              {Icon && <Icon className="size-5 shrink-0" aria-hidden />}
              {label}
            </button>
          ))}
        </div>
      </DrawerContent>
    </Drawer>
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
