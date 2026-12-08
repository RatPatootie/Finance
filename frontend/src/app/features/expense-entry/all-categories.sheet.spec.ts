import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { Category } from '../../core/db/models';
import { AllCategoriesSheet } from './all-categories.sheet';

function cat(id: string, name: string, sortOrder: number): Category {
  return { id, name, sortOrder, isHidden: 0, isDeleted: 0, updatedAt: 'x' };
}

describe('AllCategoriesSheet', () => {
  let dismiss: ReturnType<typeof vi.fn>;

  async function render(active: boolean) {
    dismiss = vi.fn();
    const categories = signal([cat('f', 'Food', 0), cat('u', 'Fun', 1), cat('c', 'Coffee', 2)]);
    TestBed.configureTestingModule({
      providers: [
        { provide: MatBottomSheetRef, useValue: { dismiss } },
        { provide: MAT_BOTTOM_SHEET_DATA, useValue: { categories, active } },
      ],
    });
    const fixture = TestBed.createComponent(AllCategoriesSheet);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const names = () => [...el.querySelectorAll('app-category-grid .name')].map((n) => n.textContent!.trim());
    const tile = (name: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('app-category-grid button')].find((b) => b.querySelector('.name')!.textContent!.trim() === name)!;
    const search = async (text: string) => {
      const input = el.querySelector<HTMLInputElement>('[data-testid="category-search"]')!;
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    return { el, names, tile, search };
  }

  it('lists every offered category in order, with no management controls', async () => {
    const { el, names } = await render(true);
    expect(names()).toEqual(['Food', 'Fun', 'Coffee']);
    const labels = [...el.querySelectorAll('button')].map((b) => b.textContent ?? '');
    expect(labels.some((t) => /add|new|edit|rename|remove|delete/i.test(t))).toBe(false);
  });

  it('search keeps names containing the text, ignoring case and spaces', async () => {
    const { names, search } = await render(true);
    await search(' fo');
    expect(names()).toEqual(['Food']);
    await search('F');
    expect(names()).toEqual(['Food', 'Fun', 'Coffee']);
  });

  it('says "No categories found" without a match', async () => {
    const { el, names, search } = await render(true);
    await search('zzz');
    expect(names()).toEqual([]);
    expect(el.textContent).toContain('No categories found');
  });

  it('returns the picked id when the amount is above zero', async () => {
    const { tile } = await render(true);
    tile('Coffee').click();
    expect(dismiss).toHaveBeenCalledWith('c');
  });

  it('shows inactive tiles at zero and does not pick', async () => {
    const { tile } = await render(false);
    expect(tile('Food').getAttribute('aria-disabled')).toBe('true');
    tile('Food').click();
    expect(dismiss).not.toHaveBeenCalled();
  });

  it('close returns nothing', async () => {
    const { el } = await render(true);
    el.querySelector<HTMLButtonElement>('[data-testid="close-all-categories"]')!.click();
    expect(dismiss).toHaveBeenCalledWith(undefined);
  });
});
