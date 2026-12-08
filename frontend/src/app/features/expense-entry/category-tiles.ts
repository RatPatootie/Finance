import { addDays, DateKey } from '../../core/date/kyiv-date';
import { Category, Expense } from '../../core/db/models';

export const MAX_TILES = 8;
export const USAGE_DAYS = 60;

export interface PickedTiles {
  tiles: Category[];
  hasMore: boolean;
}

export function usageWindowStart(today: DateKey): DateKey {
  return addDays(today, -(USAGE_DAYS - 1));
}

// The chosen tiles keep the picker's order, so they don't jump around under the thumb after a save.
export function pickTiles(
  categories: readonly Category[],
  expenses: readonly Pick<Expense, 'categoryId' | 'date' | 'isDeleted'>[],
  today: DateKey,
): PickedTiles {
  if (categories.length <= MAX_TILES) return { tiles: [...categories], hasMore: false };
  const from = usageWindowStart(today);
  const counts = new Map<string, number>();
  for (const e of expenses) {
    if (e.isDeleted || e.date < from || e.date > today) continue;
    counts.set(e.categoryId, (counts.get(e.categoryId) ?? 0) + 1);
  }
  const position = new Map(categories.map((c, i) => [c.id, i]));
  const chosen = [...categories]
    .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || position.get(a.id)! - position.get(b.id)!)
    .slice(0, MAX_TILES - 1)
    .sort((a, b) => position.get(a.id)! - position.get(b.id)!);
  return { tiles: chosen, hasMore: true };
}
