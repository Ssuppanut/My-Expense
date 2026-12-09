import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import type { Transaction } from '@/db/types';
import { strings } from '@/lib/strings';

export function QuickAddSheet({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing?: Transaction;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerTitle>
          {editing ? strings.quickAdd.titleEdit : strings.quickAdd.titleNew}
        </DrawerTitle>
        <DrawerDescription>{strings.quickAdd.description}</DrawerDescription>
      </DrawerContent>
    </Drawer>
  );
}
