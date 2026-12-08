import { Category } from './models';

export const CATEGORY_ICONS: readonly string[] = [
  '🍔', '🛒', '☕', '🍕', '🍰', '🍷', '🍎', '🥖',
  '🚌', '🚕', '🚗', '⛽', '🚲', '✈️', '🚆', '🅿️',
  '🏠', '💡', '🔧', '🧺', '🛋️', '📱', '💻', '📶',
  '💊', '🩺', '🦷', '💪', '💇', '🧴', '🐾', '👶',
  '🎉', '🎬', '🎮', '📚', '🎵', '⚽', '🛍️', '👕',
  '🎁', '💰', '💳', '🏦', '🎓', '❤️', '🌴', '❄️',
];

export const DEFAULT_ICONS: Readonly<Record<string, string>> = {
  Food: '🍔',
  Transport: '🚌',
  Health: '💊',
  Shopping: '🛍️',
  Fun: '🎉',
};

export function isCategoryIcon(icon: unknown): icon is string {
  return typeof icon === 'string' && CATEGORY_ICONS.includes(icon);
}

export function categoryBadge(c: Pick<Category, 'name' | 'icon'>): string {
  if (isCategoryIcon(c.icon)) return c.icon;
  const first = [...c.name.trim()][0];
  return first ? first.toLocaleUpperCase() : '?';
}
