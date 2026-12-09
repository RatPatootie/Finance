import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { switchMap } from 'rxjs';
import { BudgetService } from '../../core/budget/budget.service';
import { TodayService } from '../../core/date/today.service';
import { formatRange } from '../../core/date/week';
import { CategoryRepository } from '../../core/db/category.repository';
import { ExpenseRepository } from '../../core/db/expense.repository';
import { SettingsRepository } from '../../core/db/settings.repository';
import { formatUah } from '../../core/money/money';
import {
  categoryShares,
  compareWithPrevious,
  comparisonText,
  dailyBars,
  periodRange,
  periodTotals,
} from '../../core/stats/stats';
import { SLICE_COUNT, StatsDonut } from './stats-donut';
import { StatsBars } from './stats-bars';

@Component({
  selector: 'app-stats-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatsDonut, StatsBars],
  templateUrl: './stats.page.html',
  styleUrl: './stats.page.scss',
})
export class StatsPage {
  private readonly router = inject(Router);
  private readonly expenses = inject(ExpenseRepository);
  private readonly budget = inject(BudgetService);
  private readonly categories = inject(CategoryRepository).all;
  private readonly settings = inject(SettingsRepository).settings;
  private readonly today = inject(TodayService).today;

  protected readonly offset = signal(0);
  private readonly schedule = computed(() => this.budget.schedule() ?? this.settings()?.payday ?? 1);
  protected readonly range = computed(() => periodRange(this.today(), this.schedule(), this.offset()));
  private readonly previous = computed(() => periodRange(this.today(), this.schedule(), this.offset() - 1));
  protected readonly title = computed(() => formatRange(this.range().from, this.range().to));
  protected readonly isCurrent = computed(() => this.offset() >= 0);

  private readonly records = toSignal(
    toObservable(computed(() => `${this.previous().from}|${this.range().to}`)).pipe(
      switchMap((key) => {
        const [from, to] = key.split('|');
        return this.expenses.between$(from, to);
      }),
    ),
  );

  protected readonly loaded = computed(() => this.records() !== undefined && this.settings() !== undefined);

  private readonly totals = computed(() => periodTotals(this.records() ?? [], this.budget.frozenIds(), this.range(), this.today()));
  protected readonly spentText = computed(() => formatUah(this.totals().spent));
  protected readonly averageText = computed(() => formatUah(this.totals().average));
  protected readonly comparison = computed(() =>
    comparisonText(compareWithPrevious(this.records() ?? [], this.budget.frozenIds(), this.range(), this.previous(), this.today())),
  );

  protected readonly shares = computed(() =>
    categoryShares(this.records() ?? [], this.categories(), this.budget.frozenIds(), this.range(), this.today()),
  );
  protected readonly rows = computed(() =>
    this.shares().map((s, i) => ({ ...s, amountText: formatUah(s.amount), colour: Math.min(i, SLICE_COUNT) })),
  );

  protected readonly bars = computed(() => {
    const settings = this.settings();
    return settings ? dailyBars(this.records() ?? [], settings, this.budget.ignoredIds(), this.range(), this.today()) : [];
  });
  protected readonly hasShare = computed(() => this.settings()?.dailySharePercent !== undefined);
  protected readonly spent = computed(() => this.totals().spent);

  protected previousPeriod(): void {
    this.offset.update((o) => o - 1);
  }

  protected nextPeriod(): void {
    if (!this.isCurrent()) this.offset.update((o) => o + 1);
  }

  protected back(): void {
    void this.router.navigateByUrl('/');
  }
}
