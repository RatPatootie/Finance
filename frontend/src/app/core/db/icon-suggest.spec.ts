import indexFile from '../../../../public/emoji/suggest-index.json';
import { KEYWORD_ICONS, WHOLE_WORD_ICONS } from './category-icon-keywords';
import { isCategoryIcon } from './category-icons';
import { buildEmojiIndex, EmojiIndexFile, normalizeWords, suggestIcon, withinOneEdit } from './icon-suggest';
import { Category } from './models';

const cat = (name: string, icon?: string, extra: Partial<Category> = {}): Category =>
  ({ id: name, name, icon, sortOrder: 0, isHidden: 0, isDeleted: 0, updatedAt: '2026-11-01T00:00:00.000Z', ...extra }) as Category;

const fixture: EmojiIndexFile = {
  version: 1,
  entries: [
    ['😺', 0, 100, [['усміхнений', 'кіт'], ['кошка'], ['cat']], [['кіт'], [], ['cat']]],
    ['🐈', 3, 500, [['кіт'], ['кошка'], ['cat']], [['кіт'], [], ['cat']]],
    ['🌵', 3, 600, [['кактус'], ['кактус'], ['cactus']], [['рослина'], ['растение'], ['plant']]],
    ['🦔', 3, 700, [['їжак'], ['еж'], ['hedgehog']], [['колючий'], [], ['spiny']]],
    ['🍵', 4, 800, [['чашка', 'чаю'], ['чашка'], ['teacup']], [['напій'], ['напиток'], ['drink']]],
    ['🧉', 4, 900, [['мате'], ['мате'], ['mate']], [['напій'], ['напиток'], ['drink']]],
  ],
};
const small = buildEmojiIndex(fixture);
const real = buildEmojiIndex(indexFile as unknown as EmojiIndexFile);

describe('icon suggestion', () => {
  it('normalises case, ё and apostrophes, and splits words', () => {
    expect(normalizeWords("  Кав'ярня  НА Ёлке, ok-2 ")).toEqual(['кавярня', 'на', 'елке', 'ok', '2']);
    expect(normalizeWords('Кав’ярня')).toEqual(normalizeWords('Кавʼярня'));
  });

  it('keyword table: valid icons, stems of 3+ letters', () => {
    for (const [icon, stems] of Object.entries(KEYWORD_ICONS)) {
      expect(isCategoryIcon(icon), icon).toBe(true);
      for (const s of stems) {
        expect(s.length, s).toBeGreaterThanOrEqual(3);
        expect(normalizeWords(s), s).toEqual([s]);
      }
    }
    for (const [icon, words] of Object.entries(WHOLE_WORD_ICONS)) {
      expect(isCategoryIcon(icon), icon).toBe(true);
      for (const w of words) expect(normalizeWords(w), w).toEqual([w]);
    }
  });

  it('index scoring: exact label beats tag, languages add up, smileys lose ties', () => {
    expect(suggestIcon('Кіт', [], small)).toBe('🐈');
    expect(suggestIcon('Кактуси', [], small)).toBe('🌵');
    expect(suggestIcon('Їжаки', [], small)).toBe('🦔');
    expect(suggestIcon('напій', [], small)).toBe('🍵');
    expect(suggestIcon('Мате', [], small)).toBe('🧉');
    expect(suggestIcon('на', [], small)).toBeUndefined();
  });

  it('allows one typo only in words of 5+ letters', () => {
    expect(withinOneEdit('аптекп', 'аптека')).toBe(true);
    expect(withinOneEdit('кактсу', 'кактус')).toBe(true);
    expect(withinOneEdit('кактус', 'кактуси')).toBe(true);
    expect(withinOneEdit('кактус', 'кат')).toBe(false);
    expect(suggestIcon('Кактсу', [], small)).toBe('🌵');
    expect(suggestIcon('Аптекп', [], real)).toBe('💊');
    expect(suggestIcon('Кафа', [], real)).not.toBe('☕');
    expect(suggestIcon('ліик', [], small)).toBeUndefined();
  });

  it('own category wins, most recent first, deleted and iconless ignored', () => {
    const own = [cat('Кава', '🍰'), cat('Кавун', '🍈', { updatedAt: '2026-11-05T00:00:00.000Z' })];
    expect(suggestIcon('Кава вдома', [cat('Кава', '🍰')], real)).toBe('🍰');
    expect(suggestIcon('Кавуся', own, real)).toBe('🍈');
    expect(suggestIcon('Кава', [cat('Кава', '🍰', { isDeleted: 1 })], real)).toBe('☕');
    expect(suggestIcon('Кава', [cat('Кава'), cat('Кава2', 'abc')], real)).toBe('☕');
    expect(suggestIcon('Кіт', [cat('Кір', '🍰')], real)).toBe('🐈');
  });

  it('follows the spec scenarios', () => {
    expect(suggestIcon('АТБ', [], real)).toBe('🛒');
    expect(suggestIcon('Комуналка', [], real)).toBe('💡');
    expect(suggestIcon('Bolt', [], real)).toBe('🚕');
    expect(suggestIcon('Ліки', [], real)).toBe('💊');
    expect(suggestIcon('COFFEE', [], real)).toBe('☕');
    expect(suggestIcon('Кофе', [], real)).toBe('☕');
    for (const n of ["Кав'ярня", 'Кав’ярня', 'Кавʼярня']) expect(suggestIcon(n, [], real)).toBe('☕');
    expect(suggestIcon('Таксі на каву', [], real)).toBe('🚕');
    for (const n of ['Xyz', '', '   ']) expect(suggestIcon(n, [], real)).toBeUndefined();
  });

  it('works without the index from the built-in list', () => {
    expect(suggestIcon('Комуналка', [])).toBe('💡');
    expect(suggestIcon('Аптекп', [])).toBe('💊');
    expect(suggestIcon('Кактус', [])).toBeUndefined();
    expect(suggestIcon('Їжачок', [])).toBeUndefined();
  });

  const NAMES: [string, string][] = [
    ['Продукти', '🛒'], ['Бензин', '⛽'], ['Аптека', '💊'], ['Комуналка', '💡'], ['Суші', '🍣'],
    ['Кіт', '🐈'], ['Спортзал', '💪'], ['Подарунки', '🎁'], ['Пиво', '🍺'], ['Квіти', '💐'],
    ['Школа', '🏫'], ['Coffee', '☕'], ['Такси', '🚕'], ['Таксі', '🚕'], ['Кава', '☕'],
    ['Оренда', '🏠'], ['Інтернет', '📶'], ['Мобільний', '📱'], ['Стоматолог', '🦷'], ['Одяг', '👕'],
    ['Взуття', '👟'], ['Собака', '🐕'], ['Дитина', '👶'], ['Іграшки', '🧸'], ['Кіно', '🎬'],
    ['Ігри', '🎮'], ['Музика', '🎵'], ['Відпустка', '🌴'], ['Готель', '🏨'], ['Книги', '📚'],
    ['Податки', '🧾'], ['Благодійність', '❤️'], ['Сигарети', '🚬'], ['Перукарня', '💇'], ['Ресторан', '🍽️'],
    ['Піца', '🍕'], ['Хліб', '🥖'], ['Вино', '🍷'], ['Сільпо', '🛒'], ['Uber', '🚕'],
    ['Netflix', '📺'], ['Метро', '🚇'], ['Літак', '✈️'], ['Ремонт авто', '🔧'], ['Паркування', '🅿️'],
    ['Банан', '🍌'], ['Морозиво', '🍦'], ['Велосипед', '🚲'], ['Польща', '🇵🇱'], ['Лікар', '🩺'],
  ];

  it.each(NAMES)('suggests for %s', (name, icon) => {
    expect(suggestIcon(name, [], real)).toBe(icon);
  });

  it.each(['Xyz', 'Інше', 'Різне', 'qwerty', 'Ббб'])('no suggestion for %s', (name) => {
    expect(suggestIcon(name, [], real)).toBeUndefined();
  });

  it('1,000 suggestions take under 500 ms', () => {
    const names = NAMES.map(([n]) => n);
    const start = performance.now();
    for (let i = 0; i < 1000; i++) suggestIcon(names[i % names.length] + 'ь', [], real);
    expect(performance.now() - start).toBeLessThan(500);
  });
});
