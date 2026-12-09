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

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const EMOJI = emojiPattern();

// Older engines lack the v flag and RGI_Emoji, so fall back to pictographic code points.
function emojiPattern(): RegExp {
  try {
    return new RegExp('^\\p{RGI_Emoji}$', 'v');
  } catch {
    return /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[#*0-9]️?⃣)/u;
  }
}

export function isCategoryIcon(icon: unknown): icon is string {
  if (typeof icon !== 'string' || icon.length === 0 || icon.length > 16) return false;
  return [...segmenter.segment(icon)].length === 1 && EMOJI.test(icon);
}

export function categoryBadge(c: Pick<Category, 'name' | 'icon'>): string {
  if (isCategoryIcon(c.icon)) return c.icon;
  const first = [...c.name.trim()][0];
  return first ? first.toLocaleUpperCase() : '?';
}
