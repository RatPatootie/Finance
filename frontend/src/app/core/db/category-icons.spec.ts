import { CATEGORY_ICONS, categoryBadge, DEFAULT_ICONS, isCategoryIcon } from './category-icons';
import { DEFAULT_CATEGORIES } from './models';

describe('category icons', () => {
  it('the badge is the icon, or the upper-cased first letter', () => {
    expect(categoryBadge({ name: 'Coffee', icon: '☕' })).toBe('☕');
    expect(categoryBadge({ name: 'taxi' })).toBe('T');
    expect(categoryBadge({ name: '  bills ' })).toBe('B');
    expect(categoryBadge({ name: 'їжа' })).toBe('Ї');
  });

  it('a stored value that is not one emoji is shown as the letter', () => {
    expect(categoryBadge({ name: 'Rent', icon: 'nope' })).toBe('R');
    for (const bad of ['nope', 'abc', '', ' ', '☕☕', '☕ ', 'a☕', '1', '#', null, undefined, 5, {}]) {
      expect(isCategoryIcon(bad)).toBe(false);
    }
  });

  it('accepts any single emoji, including all of the old palette', () => {
    for (const icon of CATEGORY_ICONS) expect(isCategoryIcon(icon)).toBe(true);
    for (const icon of ['🍣', '🐈', '👩‍💻', '👨‍👩‍👧', '🇺🇦', '🇵🇱', '👍🏽', '#️⃣', '🏳️‍🌈', '❤️‍🔥']) {
      expect(isCategoryIcon(icon)).toBe(true);
    }
    expect(categoryBadge({ name: 'Sushi', icon: '🍣' })).toBe('🍣');
  });

  it('every default category has an icon from the palette, and the palette has no repeats', () => {
    for (const name of DEFAULT_CATEGORIES) expect(isCategoryIcon(DEFAULT_ICONS[name])).toBe(true);
    expect(new Set(CATEGORY_ICONS).size).toBe(CATEGORY_ICONS.length);
  });
});
