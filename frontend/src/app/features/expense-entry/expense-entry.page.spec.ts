import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { provideNativeDateAdapter } from '@angular/material/core';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { CategoryRepository } from '../../core/db/category.repository';
import { ExpenseRepository } from '../../core/db/expense.repository';
import { FinanceDb } from '../../core/db/finance-db';
import { provideTestDb, until } from '../../core/db/testing';
import { CLOCK } from '../../core/date/clock';
import { Toast } from '../../core/ui/toast';
import { AllCategoriesSheet } from './all-categories.sheet';
import { ExpenseEntryPage } from './expense-entry.page';

describe('ExpenseEntryPage', () => {
  let now: Date;
  let db: FinanceDb;
  let toast: { show: ReturnType<typeof vi.fn> };
  let navigate: ReturnType<typeof vi.fn>;
  let linkDate: string | null = null;
  let sheetResult: string | undefined;
  let openSheet: ReturnType<typeof vi.fn>;

  afterEach(() => (linkDate = null));

  async function setup(prepare?: (repo: CategoryRepository) => Promise<void>) {
    now = new Date('2026-11-23T10:00:00Z'); // 12:00 Kyiv
    const test = provideTestDb();
    db = test.db;
    toast = { show: vi.fn() };
    sheetResult = undefined;
    openSheet = vi.fn(() => ({ afterDismissed: () => of(sheetResult) }));
    TestBed.configureTestingModule({
      providers: [
        ...test.providers,
        provideRouter([]),
        provideNativeDateAdapter(),
        { provide: CLOCK, useValue: () => now },
        { provide: Toast, useValue: toast },
        { provide: MatBottomSheet, useValue: { open: openSheet } },
        {
          provide: ActivatedRoute,
          useFactory: () => ({ snapshot: { queryParamMap: convertToParamMap(linkDate ? { date: linkDate } : {}) } }),
        },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true) as never;
    await TestBed.inject(CategoryRepository).seedDefaultsIfEmpty();
    if (prepare) await prepare(TestBed.inject(CategoryRepository));
    const fixture = TestBed.createComponent(ExpenseEntryPage);
    const el = fixture.nativeElement as HTMLElement;
    const categoryButton = (name: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('app-category-grid button')].find((b) => b.querySelector('.name')!.textContent!.trim() === name)!;
    await until(
      () => {
        fixture.detectChanges();
        return el.querySelector('app-category-grid button .name');
      },
      (b) => !!b,
    );
    const press = async (keys: string) => {
      for (const k of keys) el.querySelector<HTMLButtonElement>(`[data-key="${k}"]`)!.click();
      await fixture.whenStable();
    };
    const amountText = () => el.querySelector('[data-testid="amount"]')!.textContent!.trim();
    const isInactive = (b: HTMLButtonElement) => b.getAttribute('aria-disabled') === 'true';
    const waitSaved = async (count: number) => {
      for (let i = 0; i < 200; i++) {
        if ((await db.expenses.count()) >= count) return;
        await new Promise((r) => setTimeout(r, 10));
      }
      throw new Error('waitSaved(): timed out');
    };
    return { fixture, el, page: fixture.componentInstance, categoryButton, press, amountText, isInactive, waitSaved };
  }

  it('shows the categories before typing, inactive, and activates them above zero', async () => {
    const { el, categoryButton, press, isInactive } = await setup();
    const names = [...el.querySelectorAll('app-category-grid button')].map((b) => b.querySelector('.name')!.textContent!.trim());
    expect(names).toEqual(['Food', 'Transport', 'Health', 'Shopping', 'Fun']);
    expect(isInactive(categoryButton('Food'))).toBe(true);
    await press('.5');
    expect(isInactive(categoryButton('Food'))).toBe(false);
  });

  it('shows added and renamed categories and drops removed ones', async () => {
    const { el, fixture } = await setup();
    const repo = TestBed.inject(CategoryRepository);
    await repo.add('Coffee', 'normal');
    const fun = repo.listed().find((c) => c.name === 'Fun')!;
    await repo.rename(fun.id, 'Going out');
    const health = repo.listed().find((c) => c.name === 'Health')!;
    await repo.remove(health.id);
    const names = () => [...el.querySelectorAll('app-category-grid button')].map((b) => b.querySelector('.name')!.textContent!.trim());
    await until(
      () => {
        fixture.detectChanges();
        return names().join(',');
      },
      (s) => s === 'Food,Transport,Shopping,Going out,Coffee',
    );
  });

  it('lists frozen categories last with a snowflake; saving there freezes, not spends', async () => {
    const { el, fixture, press, waitSaved } = await setup();
    const repo = TestBed.inject(CategoryRepository);
    const vacation = await repo.add('Vacation', 'frozen');
    await until(
      () => {
        fixture.detectChanges();
        return [...el.querySelectorAll('app-category-grid button')].map((b) => b.querySelector('.name')!.textContent!.trim()).join(',');
      },
      (s) => s === 'Food,Transport,Health,Shopping,Fun,Vacation',
    );
    const button = [...el.querySelectorAll<HTMLButtonElement>('app-category-grid button')].at(-1)!;
    expect(button.querySelector('svg[aria-label="Frozen"]')).not.toBeNull();
    await press('2000');
    button.click();
    await waitSaved(1);
    expect((await db.expenses.toArray())[0]).toMatchObject({ categoryId: vacation.id, amountKopecks: 200_000 });
    await until(
      () => toast.show.mock.calls.length,
      (n) => n > 0,
    );
    expect(toast.show.mock.calls[0][0]).toMatch(/^Frozen 2.000,00.₴ · Vacation$/);
  });

  it('starts on the past day from the link and saves to it', async () => {
    linkDate = '2026-11-22';
    const { el, categoryButton, press, waitSaved } = await setup();
    expect(el.querySelector('[data-testid="date-label"]')!.textContent!.trim()).toBe('Yesterday · Sun 22 Nov');
    await press('70');
    categoryButton('Food').click();
    await waitSaved(1);
    expect((await db.expenses.toArray())[0].date).toBe('2026-11-22');
  });

  it('ignores a future or malformed date in the link', async () => {
    for (const bad of ['2026-11-25', 'tomorrow']) {
      TestBed.resetTestingModule();
      linkDate = bad;
      const { el } = await setup();
      expect(el.querySelector('[data-testid="date-label"]')!.textContent!.trim()).toBe('Today');
    }
  });

  it('has no calculator keys', async () => {
    const { el } = await setup();
    for (const op of ['+', '-', '*', '/', '=']) expect(el.querySelector(`[data-key="${op}"]`)).toBeNull();
  });

  it('ignores category taps at zero', async () => {
    const { categoryButton, press } = await setup();
    await press('00.00');
    categoryButton('Food').click();
    await new Promise((r) => setTimeout(r, 50));
    expect(await db.expenses.count()).toBe(0);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('saves amount + category for today, confirms and returns home', async () => {
    const { categoryButton, press, waitSaved } = await setup();
    await press('85');
    categoryButton('Food').click();
    await waitSaved(1);
    await until(
      () => navigate.mock.calls.length,
      (n) => n > 0,
    );
    const stored = await db.expenses.toArray();
    expect(stored[0]).toMatchObject({ amountKopecks: 8500, date: '2026-11-23', isDeleted: 0 });
    expect(toast.show.mock.calls[0][0]).toMatch(/^Saved 85,00.₴ · Food$/);
    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('close returns home without saving', async () => {
    const { el, press } = await setup();
    await press('40');
    el.querySelector<HTMLButtonElement>('[data-testid="close-entry"]')!.click();
    expect(navigate).toHaveBeenCalledWith('/');
    expect(await db.expenses.count()).toBe(0);
  });

  it('a category tap right after typing saves, before the screen re-renders', async () => {
    const { el, categoryButton, waitSaved } = await setup();
    el.querySelector<HTMLButtonElement>('[data-key="7"]')!.click();
    categoryButton('Food').click();
    await waitSaved(1);
    expect((await db.expenses.toArray())[0].amountKopecks).toBe(700);
  });

  it('a fast double tap stores only one expense', async () => {
    const { categoryButton, press, waitSaved } = await setup();
    await press('40');
    categoryButton('Transport').click();
    categoryButton('Transport').click();
    await waitSaved(1);
    await new Promise((r) => setTimeout(r, 50));
    expect(await db.expenses.count()).toBe(1);
  });

  it('a past date is stored and clearly shown before saving', async () => {
    const { el, page, fixture, categoryButton, press, waitSaved } = await setup();
    (page as unknown as { onDatePicked(d: string): void }).onDatePicked('2026-11-22');
    await fixture.whenStable();
    expect(el.querySelector('[data-testid="date-label"]')!.textContent!.trim()).toBe('Yesterday · Sun 22 Nov');
    await press('60');
    categoryButton('Fun').click();
    await waitSaved(1);
    expect((await db.expenses.toArray())[0]).toMatchObject({ amountKopecks: 6000, date: '2026-11-22' });
  });

  it('a new entry screen starts on today again', async () => {
    const { page } = await setup();
    (page as unknown as { onDatePicked(d: string): void }).onDatePicked('2026-11-22');
    const second = TestBed.createComponent(ExpenseEntryPage);
    await second.whenStable();
    expect((second.nativeElement as HTMLElement).querySelector('[data-testid="date-label"]')!.textContent!.trim()).toBe('Today');
  });

  it('uses the new day after midnight Kyiv time even if the app stayed open', async () => {
    const { categoryButton, press, waitSaved } = await setup();
    now = new Date('2026-11-23T22:30:00Z'); // 00:30 on 24 Nov in Kyiv
    await press('10');
    categoryButton('Food').click();
    await waitSaved(1);
    expect((await db.expenses.toArray())[0].date).toBe('2026-11-24');
  });

  it('keeps the amount, stays open and shows an error when storage fails', async () => {
    const { categoryButton, press, amountText, isInactive, fixture } = await setup();
    vi.spyOn(TestBed.inject(ExpenseRepository), 'add').mockRejectedValue(new Error('QuotaExceeded'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await press('12');
    categoryButton('Health').click();
    await until(
      () => toast.show.mock.calls.length,
      (n) => n > 0,
    );
    await fixture.whenStable();
    expect(amountText()).toBe('12');
    expect(toast.show.mock.calls[0][0]).toMatch(/Couldn't save/);
    expect(navigate).not.toHaveBeenCalled();
    expect(isInactive(categoryButton('Health'))).toBe(false);
  });

  describe("many categories", () => {
    const extra = ["Coffee", "Taxi", "Pets", "Gifts", "Books", "Ski", "Rent"];
    const addMany = async (repo: CategoryRepository) => {
      for (const name of extra) await repo.add(name, "normal");
    };
    const tileNames = (el: HTMLElement) =>
      [...el.querySelectorAll("app-category-grid button")].map((b) => b.querySelector(".name")!.textContent!.trim());
    const idOf = async (name: string) => (await db.categories.toArray()).find((c) => c.name === name)!.id;

    it("shows the 7 most used in sort order, then More", async () => {
      const { el, fixture } = await setup(async (repo) => {
        await addMany(repo);
        const expenses = TestBed.inject(ExpenseRepository);
        const ids = new Map((await db.categories.toArray()).map((c) => [c.name, c.id]));
        const uses: [string, number][] = [["Coffee", 5], ["Rent", 4], ["Books", 3], ["Ski", 3], ["Gifts", 2], ["Pets", 1], ["Taxi", 1]];
        for (const [name, n] of uses)
          for (let i = 0; i < n; i++) await expenses.add({ amountKopecks: 100, categoryId: ids.get(name)!, date: "2026-11-20" });
      });
      await until(
        () => {
          fixture.detectChanges();
          return tileNames(el).join(",");
        },
        (s) => s === "Coffee,Taxi,Pets,Gifts,Books,Ski,Rent,More",
      );
    });

    it("with no expenses shows the first 7 and More, which opens every category, inactive before typing", async () => {
      const { el, fixture } = await setup(addMany);
      await until(
        () => {
          fixture.detectChanges();
          return tileNames(el).join(",");
        },
        (s) => s === "Food,Transport,Health,Shopping,Fun,Coffee,Taxi,More",
      );
      el.querySelector<HTMLButtonElement>("[data-testid=\"more-categories\"]")!.click();
      expect(openSheet).toHaveBeenCalledWith(AllCategoriesSheet, expect.objectContaining({ ariaLabel: "All categories" }));
      const data = openSheet.mock.calls[0][1].data;
      expect(data.active).toBe(false);
      const all = await until(
        () => data.categories().map((c: { name: string }) => c.name),
        (names: string[]) => names.length === 12,
      );
      expect(all).toEqual(["Food", "Transport", "Health", "Shopping", "Fun", ...extra]);
    });

    it("saves the category picked in the sheet and returns home", async () => {
      const { el, fixture, press, waitSaved } = await setup(addMany);
      await until(
        () => {
          fixture.detectChanges();
          return el.querySelector<HTMLButtonElement>("[data-testid=\"more-categories\"]");
        },
        (b) => !!b,
      );
      await press("120");
      sheetResult = await idOf("Books");
      el.querySelector<HTMLButtonElement>("[data-testid=\"more-categories\"]")!.click();
      expect(openSheet.mock.calls[0][1].data.active).toBe(true);
      await waitSaved(1);
      expect((await db.expenses.toArray())[0]).toMatchObject({ amountKopecks: 12000, categoryId: sheetResult });
      await until(
        () => navigate.mock.calls.length,
        (n) => n > 0,
      );
      expect(navigate).toHaveBeenCalledWith("/");
    });

    it("closing the sheet keeps the amount and stores nothing", async () => {
      const { el, fixture, press, amountText } = await setup(addMany);
      await until(
        () => {
          fixture.detectChanges();
          return el.querySelector<HTMLButtonElement>("[data-testid=\"more-categories\"]");
        },
        (b) => !!b,
      );
      await press("85");
      el.querySelector<HTMLButtonElement>("[data-testid=\"more-categories\"]")!.click();
      await new Promise((r) => setTimeout(r, 30));
      await fixture.whenStable();
      expect(amountText()).toBe("85");
      expect(await db.expenses.count()).toBe(0);
      expect(navigate).not.toHaveBeenCalled();
    });

    it("does not offer a hidden category on the screen or in the sheet", async () => {
      const { el, fixture } = await setup(async (repo) => {
        await addMany(repo);
        await db.categories.update(await idOf("Fun"), { isHidden: 1 });
      });
      await until(
        () => {
          fixture.detectChanges();
          return tileNames(el).join(",");
        },
        (s) => s === "Food,Transport,Health,Shopping,Coffee,Taxi,Pets,More",
      );
      el.querySelector<HTMLButtonElement>("[data-testid=\"more-categories\"]")!.click();
      expect(openSheet.mock.calls[0][1].data.categories().some((c: { name: string }) => c.name === "Fun")).toBe(false);
    });
  });
});
