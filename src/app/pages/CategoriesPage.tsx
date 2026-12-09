import { useState } from 'react';
import { toast } from 'sonner';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArchiveRestore, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/settings/PageHeader';
import { CategoryFormDialog } from '@/components/settings/CategoryFormDialog';
import { DeleteCategoryDialog } from '@/components/settings/DeleteCategoryDialog';
import { CategoryIcon } from '@/components/CategoryIcon';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { LoadingState } from '@/components/ui/states';
import { SAVE_ON_TAP_KEY, useCategories, useSaveOnCategoryTap } from '@/hooks/useData';
import { reorderCategories, setMeta, updateCategory } from '@/db/repo';
import type { Category } from '@/db/types';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

function RowActions({
  category,
  onEdit,
  onDelete,
}: {
  category: Category;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('common.editItem', { name: category.name })}
        onClick={onEdit}
      >
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('common.deleteItem', { name: category.name })}
        onClick={onDelete}
        className="text-destructive hover:text-destructive"
      >
        <Trash2 />
      </Button>
    </>
  );
}

/** Quick add behaviour that depends on categories: save on the category tap. */
function SaveOnTapRow() {
  const { t } = useTranslation();
  const saveOnTap = useSaveOnCategoryTap();
  return (
    <Card className="flex items-center justify-between gap-4">
      <div className="min-w-0 space-y-1">
        <Label htmlFor="save-on-tap">{t('settings.saveOnTap')}</Label>
        <p className="text-sm text-muted-foreground">{t('settings.saveOnTapDesc')}</p>
      </div>
      <Switch
        id="save-on-tap"
        checked={saveOnTap}
        onCheckedChange={(v) => void setMeta(SAVE_ON_TAP_KEY, v)}
      />
    </Card>
  );
}

function SortableRow({
  category,
  onEdit,
  onDelete,
}: {
  category: Category;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-center gap-2 bg-card py-1.5 pr-2',
        isDragging && 'relative z-10 rounded-lg bg-accent',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={t('categories.dragHandle', { name: category.name })}
        className="inline-flex size-11 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-5" aria-hidden />
      </button>
      <CategoryIcon icon={category.icon} color={category.color} />
      <span className="min-w-0 flex-1 truncate font-medium">{category.name}</span>
      <RowActions category={category} onEdit={onEdit} onDelete={onDelete} />
    </li>
  );
}

export function CategoriesPage() {
  const { t } = useTranslation();
  const categories = useCategories();
  const [editing, setEditing] = useState<Category | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [deleting, setDeleting] = useState<Category | undefined>();
  const [optimistic, setOptimistic] = useState<string[] | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (!categories) {
    return (
      <>
        <PageHeader title={t('categories.title')} backTo="/settings" />
        <LoadingState />
      </>
    );
  }

  const activeAll = categories.filter((c) => !c.archived);
  const byId = new Map(activeAll.map((c) => [c.id, c]));
  const active =
    optimistic && optimistic.length === activeAll.length && optimistic.every((id) => byId.has(id))
      ? optimistic.map((id) => byId.get(id)!)
      : activeAll;
  const archived = categories.filter((c) => c.archived);

  const openForm = (c?: Category) => {
    setEditing(c);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const onDragEnd = (e: DragEndEvent) => {
    const { active: a, over } = e;
    if (!over || a.id === over.id) return;
    const ids = active.map((c) => c.id);
    const next = arrayMove(ids, ids.indexOf(String(a.id)), ids.indexOf(String(over.id)));
    setOptimistic(next);
    // Archived categories keep their place after the active ones.
    void reorderCategories([...next, ...archived.map((c) => c.id)]).finally(() =>
      setOptimistic(null),
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('categories.title')}
        backTo="/settings"
        action={
          <Button size="sm" onClick={() => openForm()}>
            <Plus aria-hidden /> {t('common.add')}
          </Button>
        }
      />

      <SaveOnTapRow />

      <Card className="overflow-hidden p-0">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={active.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-1 py-1">
              {active.map((c) => (
                <SortableRow
                  key={c.id}
                  category={c}
                  onEdit={() => openForm(c)}
                  onDelete={() => setDeleting(c)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      </Card>

      {archived.length > 0 && (
        <section aria-labelledby="archived-title" className="space-y-2">
          <h2 id="archived-title" className="px-1 text-sm font-semibold text-muted-foreground">
            {t('categories.archivedSection')}
          </h2>
          <Card className="p-0">
            <ul className="space-y-1 py-1">
              {archived.map((c) => (
                <li key={c.id} className="flex items-center gap-2 py-1.5 pr-2 pl-3 opacity-80">
                  <CategoryIcon icon={c.icon} color={c.color} />
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t('categories.unarchive', { name: c.name })}
                    onClick={() =>
                      void updateCategory(c.id, { archived: false }).then(() =>
                        toast.success(t('categories.saved')),
                      )
                    }
                  >
                    <ArchiveRestore />
                  </Button>
                  <RowActions
                    category={c}
                    onEdit={() => openForm(c)}
                    onDelete={() => setDeleting(c)}
                  />
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}

      <CategoryFormDialog
        key={formKey}
        open={formOpen}
        onOpenChange={setFormOpen}
        category={editing}
      />
      {deleting && (
        <DeleteCategoryDialog
          category={deleting}
          categories={categories}
          onOpenChange={(o) => !o && setDeleting(undefined)}
        />
      )}
    </div>
  );
}
