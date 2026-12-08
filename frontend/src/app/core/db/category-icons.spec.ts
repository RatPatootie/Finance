import { CATEGORY_ICONS, categoryBadge, DEFAULT_ICONS, isCategoryIcon } from './category-icons';
import { DEFAULT_CATEGORIES } from './models';

describe('category icons', () => {
  it('the badge is the icon, or the upper-cased first letter', () => {
    expect(categoryBadge({ name: 'Coffee', icon: '☕' })).toBe('☕');
    expect(categoryBadge({ name: 'taxi' })).toBe('T');
    expect(categoryBadge({ name: '  bills ' })).toBe('B');
    expect(categoryBadge({ name: 'їжа' })).toBe('Ї');
  });

  it('an icon outside the palette is shown as the letter', () => {
    expect(categoryBadge({ name: 'Rent', icon: 'nope' })).toBe('R');
    expect(isCategoryIcon('nope')).toBe(false);
    expect(isCategoryIcon(undefined)).toBe(false);
  });

  it('every default category has an icon from the palette, and the palette has no repeats', () => {
    for (const name of DEFAULT_CATEGORIES) expect(isCategoryIcon(DEFAULT_ICONS[name])).toBe(true);
    expect(new Set(CATEGORY_ICONS).size).toBe(CATEGORY_ICONS.length);
  });
});
