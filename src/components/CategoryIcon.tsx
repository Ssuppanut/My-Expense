import type { LucideIcon } from 'lucide-react';
import {
  Baby,
  Book,
  Briefcase,
  Bus,
  Car,
  Cat,
  Coffee,
  Dumbbell,
  Ellipsis,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  Laptop,
  Music,
  PawPrint,
  Pill,
  Plane,
  Receipt,
  Scissors,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Train,
  Utensils,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/** Curated icon set for categories, keyed by lucide icon name. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  coffee: Coffee,
  'shopping-cart': ShoppingCart,
  car: Car,
  bus: Bus,
  train: Train,
  fuel: Fuel,
  plane: Plane,
  home: House,
  zap: Zap,
  wifi: Wifi,
  smartphone: Smartphone,
  receipt: Receipt,
  'shopping-bag': ShoppingBag,
  shirt: Shirt,
  scissors: Scissors,
  'heart-pulse': HeartPulse,
  pill: Pill,
  dumbbell: Dumbbell,
  'gamepad-2': Gamepad2,
  music: Music,
  book: Book,
  'graduation-cap': GraduationCap,
  baby: Baby,
  'paw-print': PawPrint,
  cat: Cat,
  gift: Gift,
  briefcase: Briefcase,
  laptop: Laptop,
  landmark: Landmark,
  wrench: Wrench,
  sparkles: Sparkles,
  ellipsis: Ellipsis,
};

export const ICON_NAMES = Object.keys(CATEGORY_ICONS);

/** 12 swatch palette for categories. */
export const CATEGORY_COLORS = [
  '#F97316',
  '#EF4444',
  '#EC4899',
  '#8B5CF6',
  '#6366F1',
  '#3B82F6',
  '#06B6D4',
  '#14B8A6',
  '#10B981',
  '#84CC16',
  '#EAB308',
  '#64748B',
];

export function CategoryIcon({
  icon,
  color,
  className,
  size = 'md',
}: {
  icon: string;
  color: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const Icon = CATEGORY_ICONS[icon] ?? Ellipsis;
  const box = size === 'sm' ? 'size-8' : size === 'lg' ? 'size-12' : 'size-10';
  const glyph = size === 'sm' ? 'size-4' : size === 'lg' ? 'size-6' : 'size-5';
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        box,
        className,
      )}
      style={{ backgroundColor: `${color}26`, color }}
    >
      <Icon className={glyph} />
    </span>
  );
}
