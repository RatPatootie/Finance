import { computed, inject, Injectable, Signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { TodayService } from '../date/today.service';
import { CategoryRepository } from '../db/category.repository';
import { ExpenseRepository } from '../db/expense.repository';
import { categoryType, countsInBudget, Expense } from '../db/models';
import { SettingsRepository } from '../db/settings.repository';
import { DateKey } from '../date/kyiv-date';
import {
  Budget,
  budgetWalk,
  computeBudget,
  DayFigures,
  FrozenTotals,
  frozenTotals,
  PaySummary,
  paySummary,
  periodStart,
} from './budget';

@Injectable({ providedIn: 'root' })
export class BudgetService {
  private readonly settingsRepo = inject(SettingsRepository);
  private readonly expenses = inject(ExpenseRepository);
  private readonly categories = inject(CategoryRepository);
  private readonly today = inject(TodayService).today;

  private readonly frozenKey = computed(() =>
    this.categories
      .all()
      .filter((c) => categoryType(c) === 'frozen')
      .map((c) => c.id)
      .sort()
      .join(','),
  );

  readonly frozenIds: Signal<ReadonlySet<string>> = computed(() => new Set(this.frozenKey().split(',').filter(Boolean)));

  readonly excludedIds: Signal<ReadonlySet<string>> = computed(
    () => new Set(this.categories.all().filter((c) => categoryType(c) === 'normal' && !countsInBudget(c)).map((c) => c.id)),
  );

  readonly ignoredIds: Signal<ReadonlySet<string>> = computed(() => new Set([...this.frozenIds(), ...this.excludedIds()]));

  private readonly frozenRecords: Signal<Expense[] | undefined> = toSignal(
    toObservable(this.frozenKey).pipe(switchMap((key) => (key ? this.expenses.inCategories$(key.split(',')) : of([])))),
  );

  readonly frozen: Signal<FrozenTotals | undefined> = computed(() => {
    const records = this.frozenRecords();
    return records ? frozenTotals(records, this.frozenIds(), this.today()) : undefined;
  });

  private readonly sinceAnchor: Signal<Expense[] | null | undefined> = toSignal(
    toObservable(this.settingsRepo.settings).pipe(
      map((s) => (s === undefined ? undefined : s.balanceDate)),
      distinctUntilChanged(),
      switchMap((date) => (date === undefined ? of(undefined) : date === null ? of(null) : this.expenses.since$(date))),
    ),
  );

  readonly resetDay = computed(() => this.settingsRepo.settings()?.budgetResetDay ?? 1);
  private readonly periodFrom = computed(() => periodStart(this.today(), this.resetDay()));

  private readonly periodRecords: Signal<Expense[] | undefined> = toSignal(
    toObservable(computed(() => `${this.periodFrom()}|${this.today()}`)).pipe(
      switchMap((range) => {
        const [from, to] = range.split('|');
        return this.expenses.between$(from, to);
      }),
    ),
  );

  // undefined while loading, so no wrong figure flashes; null when no balance is set yet.
  readonly budget: Signal<Budget | null | undefined> = computed(() => {
    const settings = this.settingsRepo.settings();
    if (settings === undefined) return undefined;
    if (settings.balanceKopecks === null) return null;
    const expenses = this.sinceAnchor();
    const frozen = this.frozen();
    const periodRecords = this.periodRecords();
    if (!expenses || !frozen || !periodRecords) return undefined;
    return computeBudget(
      settings,
      expenses,
      this.today(),
      { ids: this.frozenIds(), total: frozen.total },
      periodRecords,
      this.excludedIds(),
    );
  });

  readonly hasDailyShare = computed(() => this.settingsRepo.settings()?.dailySharePercent !== undefined);

  private readonly payFrom = computed(() => periodStart(this.today(), this.settingsRepo.settings()?.payday ?? 1));

  private readonly payRecords: Signal<Expense[] | undefined> = toSignal(
    toObservable(computed(() => `${this.payFrom()}|${this.today()}`)).pipe(
      switchMap((range) => {
        const [from, to] = range.split('|');
        return this.expenses.between$(from, to);
      }),
    ),
  );

  readonly paySummary: Signal<(PaySummary & { frozen: number }) | undefined> = computed(() => {
    const settings = this.settingsRepo.settings();
    const frozen = this.frozen();
    const records = this.payRecords();
    if (!settings || !frozen || !records) return undefined;
    return { ...paySummary(settings, records, this.today(), this.ignoredIds()), frozen: frozen.total };
  });

  // The records must reach back to the start of the period containing `from`, or the carry comes out wrong.
  figures(records: readonly Expense[], from: DateKey, to: DateKey): Map<DateKey, DayFigures> | null {
    const settings = this.settingsRepo.settings();
    return settings ? budgetWalk(settings, records, from, to, this.ignoredIds()) : null;
  }

  periodStartOf(day: DateKey): DateKey {
    return periodStart(day, this.resetDay());
  }
}
