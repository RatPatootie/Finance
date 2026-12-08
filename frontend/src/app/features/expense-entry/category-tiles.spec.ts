import { Category } from '../../core/db/models';
import { pickTiles } from './category-tiles';

const cats = (n: number): Category[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `c${i}`,
    name: `Cat ${i}`,
    sortOrder: i,
    isHidden: 0,
    isDeleted: 0,
    updatedAt: 'x',
  }));

const uses = (categoryId: string, n: number, date = '2026-12-01', isDeleted: 0 | 1 = 0) =>
  Array.from({ length: n }, () => ({ categoryId, date, isDeleted }));

const ids = (r: { tiles: Category[] }) => r.tiles.map((c) => c.id);

describe('pickTiles', () => {
  const today = '2026-12-08';

  it('shows all of 8 or fewer, in order, without More', () => {
    expect(pickTiles(cats(6), uses('c5', 9), today)).toEqual({ tiles: cats(6), hasMore: false });
    const eight = pickTiles(cats(8), [], today);
    expect(ids(eight)).toEqual(['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7']);
    expect(eight.hasMore).toBe(false);
  });

  it('with more than 8 shows the 7 most used, in sort order, plus More', () => {
    const expenses = [
      ...uses('c9', 20),
      ...uses('c0', 15),
      ...uses('c11', 9),
      ...uses('c4', 6),
      ...uses('c7', 4),
      ...uses('c2', 2),
      ...uses('c10', 1),
    ];
    const result = pickTiles(cats(12), expenses, today);
    expect(ids(result)).toEqual(['c0', 'c2', 'c4', 'c7', 'c9', 'c10', 'c11']);
    expect(result.hasMore).toBe(true);
  });

  it('breaks ties and fills unused slots in sort order', () => {
    const result = pickTiles(cats(12), [...uses('c10', 3), ...uses('c11', 3), ...uses('c8', 3)], today);
    expect(ids(result)).toEqual(['c0', 'c1', 'c2', 'c3', 'c8', 'c10', 'c11']);
  });

  it('with no expenses shows the first 7', () => {
    const result = pickTiles(cats(10), [], today);
    expect(ids(result)).toEqual(['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6']);
    expect(result.hasMore).toBe(true);
  });

  it('does not count expenses older than 60 days or deleted ones', () => {
    const result = pickTiles(cats(10), [...uses('c9', 30, '2026-10-09'), ...uses('c8', 5, today, 1)], today);
    expect(ids(result)).toEqual(['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6']);
  });

  it('counts the 60-day window across a month end', () => {
    const at = '2026-03-01';
    expect(ids(pickTiles(cats(10), uses('c9', 1, '2026-01-01'), at))).toContain('c9');
    expect(ids(pickTiles(cats(10), uses('c9', 1, '2025-12-31'), at))).not.toContain('c9');
  });
});
