import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CLOCK } from '../../../core/date/clock';
import { CategoryRepository } from '../../../core/db/category.repository';
import { ExpenseRepository } from '../../../core/db/expense.repository';
import { SettingsRepository } from '../../../core/db/settings.repository';
import { provideTestDb, until } from '../../../core/db/testing';
import { drag } from '../../../core/ui/gestures.testing';
import { BudgetCard } from './budget-card';

describe('BudgetCard', () => {
  async function setup(withShare = true) {
    const now = new Date('2026-11-24T10:00:00Z');
    const test = provideTestDb();
    TestBed.configureTestingModule({ providers: [...test.providers, provideRouter([]), { provide: CLOCK, useValue: () => now }] });
    const categories = TestBed.inject(CategoryRepository);
    await categories.seedDefaultsIfEmpty();
    const settings = TestBed.inject(SettingsRepository);
    await settings.setMonthlyIncome(3_000_000);
    if (withShare) await settings.setDailyShare(40);
    await settings.setBalance(1_200_000);
    const fixture = TestBed.createComponent(BudgetCard);
    const el = fixture.nativeElement as HTMLElement;
    const q = (id: string) => el.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    const text = (id: string) => (q(id)?.textContent ?? '').replace(/[  ]/g, ' ').trim();
    const settle = (predicate: () => boolean) =>
      until(
        () => {
          fixture.detectChanges();
          return predicate();
        },
        (ok) => ok,
      );
    await settle(() => !!q('budget-card'));
    return { el, q, text, settle, fixture, categories };
  }

  it('starts on the front; a swipe flips to the back and another flips back', async () => {
    const { q, settle } = await setup();
    const card = q('budget-card')!;
    expect(card.classList.contains('flipped')).toBe(false);
    expect(q('card-back')!.getAttribute('aria-hidden')).toBe('true');
    drag(card, -80);
    await settle(() => card.classList.contains('flipped'));
    expect(q('flip-card')!.getAttribute('aria-pressed')).toBe('true');
    drag(card, 80);
    await settle(() => !card.classList.contains('flipped'));
  });

  it('turns the way the finger went, and twice the same way comes back to the front', async () => {
    const { q, settle } = await setup();
    const card = q('budget-card')!;
    const inner = card.querySelector<HTMLElement>('.inner')!;
    drag(card, 80);
    await settle(() => inner.style.transform === 'rotateY(180deg)');
    drag(card, 80);
    await settle(() => inner.style.transform === 'rotateY(360deg)');
    expect(card.classList.contains('flipped')).toBe(false);
    drag(card, -80);
    await settle(() => inner.style.transform === 'rotateY(180deg)');
    expect(card.classList.contains('flipped')).toBe(true);
  });

  it('a tap flips; a vertical drag does not', async () => {
    const { q, settle, fixture } = await setup();
    const card = q('budget-card')!;
    drag(card, 10, 120);
    card.click();
    await settle(() => card.classList.contains('flipped'));
    card.click();
    fixture.detectChanges();
    expect(card.classList.contains('flipped')).toBe(false);
  });

  it('the back shows days to payday, time against money, the pace, top categories and frozen money, with no dates', async () => {
    const { el, q, text, settle, categories } = await setup();
    const id = (name: string) => categories.listed().find((c) => c.name === name)!.id;
    const vacation = await categories.add('Vacation', 'frozen');
    const expenses = TestBed.inject(ExpenseRepository);
    await expenses.add({ amountKopecks: 120_000, categoryId: id('Food'), date: '2026-11-20' });
    await expenses.add({ amountKopecks: 50_000, categoryId: id('Transport'), date: '2026-11-20' });
    await expenses.add({ amountKopecks: 30_000, categoryId: id('Fun'), date: '2026-11-21' });
    await expenses.add({ amountKopecks: 10_000, categoryId: id('Health'), date: '2026-11-21' });
    await expenses.add({ amountKopecks: 150_000, categoryId: vacation.id, date: '2026-11-20' });
    await settle(() => text('pay-frozen') === '1 500,00 ₴ frozen' && el.querySelectorAll('[data-testid="top-category"]').length === 3);
    expect(text('days-to-payday')).toBe('7');
    expect(q('time-fill')!.style.width).toBe('80%');
    expect(q('money-fill')!.style.width).toBe('18%');
    expect(text('pace')).toBe('7 500,00 ₴ under pace');
    const top = [...el.querySelectorAll('[data-testid="top-category"]')].map((li) => li.querySelector('.top-name')!.textContent!.trim());
    expect(top).toEqual(['Food', 'Transport', 'Fun']);
    expect(el.querySelector<HTMLElement>('[data-testid="top-category"] .top-bar span')!.style.width).toBe('100%');
    expect(q('card-back')!.textContent).not.toMatch(/Nov|Dec/);
  });

  it('without a daily share the back shows days, categories and a prompt, but no bars', async () => {
    const { q, settle } = await setup(false);
    await settle(() => !!q('back-setup-share'));
    expect(q('days-to-payday')).not.toBeNull();
    expect(q('race')).toBeNull();
    expect(q('pace')).toBeNull();
  });

  it('the share prompt opens the Budget page without flipping the card', async () => {
    const { q } = await setup(false);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    q('setup-share')!.click();
    expect(navigate).toHaveBeenCalledWith('/settings/budget');
    expect(q('budget-card')!.classList.contains('flipped')).toBe(false);
  });
});
