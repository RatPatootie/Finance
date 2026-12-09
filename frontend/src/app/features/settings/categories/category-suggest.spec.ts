import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import indexFile from '../../../../../public/emoji/suggest-index.json';
import { CategoryRepository } from '../../../core/db/category.repository';
import { EMOJI_INDEX_FETCH } from '../../../core/db/emoji-index.service';
import { FinanceDb } from '../../../core/db/finance-db';
import { EmojiIndexFile } from '../../../core/db/icon-suggest';
import { Category } from '../../../core/db/models';
import { provideTestDb, until } from '../../../core/db/testing';
import { CategorySheet } from './category.sheet';
import { EMOJI_PICKER_LOADER } from './emoji-picker';

describe('category sheet icon suggestions', () => {
  let db: FinanceDb;
  let repo: CategoryRepository;
  let dismiss: ReturnType<typeof vi.fn>;
  let sheetData: unknown;

  async function setup(index: 'ok' | 'fails' = 'ok') {
    const test = provideTestDb();
    db = test.db;
    dismiss = vi.fn();
    const fetchIndex = index === 'ok' ? () => Promise.resolve(indexFile as unknown as EmojiIndexFile) : () => Promise.reject(new Error('offline'));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    TestBed.configureTestingModule({
      providers: [
        ...test.providers,
        { provide: MatBottomSheetRef, useValue: { dismiss } },
        { provide: MAT_BOTTOM_SHEET_DATA, useFactory: () => sheetData },
        { provide: EMOJI_INDEX_FETCH, useValue: fetchIndex },
        { provide: EMOJI_PICKER_LOADER, useValue: () => Promise.resolve() },
      ],
    });
    repo = TestBed.inject(CategoryRepository);
    await repo.seedDefaultsIfEmpty();
    await until(
      () => repo.listed().length,
      (n) => n === 5,
    );
  }

  async function open(category?: Category) {
    sheetData = { category };
    const fixture = TestBed.createComponent(CategorySheet);
    const el = fixture.nativeElement as HTMLElement;
    const q = <E extends HTMLElement>(id: string) => el.querySelector<E>(`[data-testid="${id}"]`);
    const render = async () => {
      await new Promise((r) => setTimeout(r));
      fixture.detectChanges();
    };
    await render();
    const selected = () => (q('icon-none')!.getAttribute('aria-checked') === 'true' ? 'none' : el.querySelector('[data-testid="icon-choice"][aria-checked="true"]')?.getAttribute('aria-label'));
    const type = async (value: string) => {
      const input = q<HTMLInputElement>('category-name')!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await render();
    };
    const click = async (id: string) => {
      q<HTMLButtonElement>(id)!.click();
      await render();
    };
    const pick = async (icon: string) => {
      el.querySelector<HTMLButtonElement>(`[data-testid="icon-choice"][aria-label="${icon}"]`)!.click();
      await render();
    };
    const save = async () => {
      q<HTMLButtonElement>('save-category')!.click();
      await until(() => dismiss.mock.calls.length, (n) => n > 0);
    };
    return { el, q, selected, type, click, pick, save, render };
  }

  const stored = async (name: string) => (await db.categories.toArray()).find((c) => c.name === name && !c.isDeleted)!;
  const oldCategory = async (name: string, icon?: string) => {
    await db.categories.add({ id: name, name, sortOrder: 9, ...(icon ? { icon } : {}), isHidden: 0, isDeleted: 0, updatedAt: '2026-11-01T00:00:00.000Z' });
    return (await db.categories.get(name))!;
  };

  describe('adding', () => {
    it('the icon follows the name while typing, and clears without a match', async () => {
      await setup();
      const s = await open();
      expect(s.selected()).toBe('none');
      await s.type('Таксі');
      expect(s.selected()).toBe('🚕');
      await s.type('Кава');
      expect(s.selected()).toBe('☕');
      await s.type('Xyz');
      expect(s.selected()).toBe('none');
    });

    it("the user's pick wins over later names", async () => {
      await setup();
      const s = await open();
      await s.type('Кава');
      await s.pick('🍰');
      await s.type('Таксі');
      expect(s.selected()).toBe('🍰');
    });

    it('No icon chosen by the user is kept on save', async () => {
      await setup();
      const s = await open();
      await s.type('Кава');
      await s.click('icon-none');
      await s.type('Кава вдома');
      expect(s.selected()).toBe('none');
      await s.save();
      expect('icon' in (await stored('Кава вдома'))).toBe(false);
    });

    it('saves the suggested icon without touching the picker', async () => {
      await setup();
      const s = await open();
      await s.type('Ліки');
      await s.save();
      expect((await stored('Ліки')).icon).toBe('💊');
    });

    it('suggests from the emoji data, and from the built-in list when it fails to load', async () => {
      await setup();
      const s = await open();
      await s.type('Банан');
      expect(s.selected()).toBe('🍌');

      TestBed.resetTestingModule();
      await setup('fails');
      const offline = await open();
      await offline.type('Банан');
      expect(offline.selected()).toBe('none');
      await offline.type('Комуналка');
      expect(offline.selected()).toBe('💡');
      await offline.save();
      expect((await stored('Комуналка')).icon).toBe('💡');
    });

    it('suggests from own categories', async () => {
      await setup();
      await repo.add('Кава', 'normal', true, '🍰');
      await until(() => repo.listed().length, (n) => n === 6);
      const s = await open();
      await s.type('Кава вдома');
      expect(s.selected()).toBe('🍰');
    });
  });

  describe('editing', () => {
    it('an old category without an icon shows a suggestion and keeps No icon selected', async () => {
      await setup();
      const taxi = await oldCategory('Таксі');
      const s = await open(taxi);
      expect(s.q('icon-suggestion')!.textContent).toContain('🚕');
      expect(s.q('use-suggestion')!.getAttribute('aria-label')).toBe('Use suggested icon 🚕');
      expect(s.selected()).toBe('none');
    });

    it('Use selects the suggestion and saves it, keeping the rest', async () => {
      await setup();
      const taxi = await oldCategory('Таксі');
      const s = await open(taxi);
      await s.click('use-suggestion');
      expect(s.selected()).toBe('🚕');
      expect(s.q('icon-suggestion')).toBeNull();
      await s.save();
      expect(await db.categories.get('Таксі')).toMatchObject({ name: 'Таксі', sortOrder: 9, icon: '🚕' });
    });

    it('saving without Use keeps no icon', async () => {
      await setup();
      const taxi = await oldCategory('Таксі');
      const s = await open(taxi);
      await s.save();
      expect('icon' in (await db.categories.get('Таксі'))!).toBe(false);
    });

    it('a category with an icon gets no suggestion', async () => {
      await setup();
      const coffee = await oldCategory('Кава', '🍰');
      const s = await open(coffee);
      expect(s.q('icon-suggestion')).toBeNull();
      expect(s.selected()).toBe('🍰');
    });

    it('does not suggest from itself', async () => {
      await setup();
      const coffee = await oldCategory('Кава');
      expect((await open(coffee)).q('icon-suggestion')!.textContent).toContain('☕');

      const cake = await oldCategory('Кавуся', '🍰');
      await until(() => repo.listed().length, (n) => n === 7);
      const s = await open(cake);
      await s.click('icon-none');
      expect(s.q('icon-suggestion')!.textContent).not.toContain('🍰');
    });

    it('renaming suggests for the new name', async () => {
      await setup();
      const xyz = await oldCategory('Xyz');
      const s = await open(xyz);
      expect(s.q('icon-suggestion')).toBeNull();
      await s.type('Аптека');
      expect(s.q('icon-suggestion')!.textContent).toContain('💊');
      expect(s.selected()).toBe('none');
    });

    it('an icon outside the quick grid is shown selected as an extra first tile', async () => {
      await setup();
      const sushi = await oldCategory('Суші', '🍣');
      const s = await open(sushi);
      const first = s.el.querySelector('[data-testid="icon-choice"]')!;
      expect(first.getAttribute('aria-label')).toBe('🍣');
      expect(first.getAttribute('aria-checked')).toBe('true');
    });
  });

  describe('All emoji', () => {
    const emojiClick = (el: HTMLElement, unicode: string) =>
      el.querySelector('[data-testid="emoji-picker"]')!.dispatchEvent(Object.assign(new Event('emoji-click'), { detail: { unicode } }));

    it('picks an emoji outside the quick grid and saves it', async () => {
      await setup();
      const s = await open();
      await s.type('Суші вдома');
      await s.click('all-emoji');
      expect(s.q('icon-picker')).toBeNull();
      expect(s.q('emoji-picker')!.getAttribute('data-source')).toBe('/emoji/picker-uk.json');
      emojiClick(s.el, '🍱');
      await s.render();
      expect(s.q('emoji-picker')).toBeNull();
      expect(s.selected()).toBe('🍱');
      await s.save();
      expect((await stored('Суші вдома')).icon).toBe('🍱');
    });

    it('a search with no result picks nothing, and Back keeps the icon', async () => {
      await setup();
      const s = await open();
      await s.type('Кава');
      await s.click('all-emoji');
      await s.click('emoji-back');
      expect(s.selected()).toBe('☕');
    });
  });
});
