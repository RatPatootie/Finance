import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BudgetService } from '../../../core/budget/budget.service';
import { CategoryRepository } from '../../../core/db/category.repository';
import { ExpenseRepository } from '../../../core/db/expense.repository';
import { Category, categoryType } from '../../../core/db/models';
import { TodayService } from '../../../core/date/today.service';
import { formatUah } from '../../../core/money/money';
import { SettingsHeader } from '../settings-header';
import { SettingsIo } from '../settings-io';

@Component({
  selector: 'app-frozen-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SettingsHeader],
  templateUrl: './frozen-settings.page.html',
  styleUrls: ['../settings-shared.scss', './frozen-settings.page.scss'],
})
export class FrozenSettingsPage {
  private readonly totals = inject(BudgetService).frozen;
  private readonly categories = inject(CategoryRepository).listed;
  private readonly expenses = inject(ExpenseRepository);
  private readonly today = inject(TodayService).today;
  private readonly io = inject(SettingsIo);

  protected readonly money = formatUah;
  protected readonly rows = computed(() => {
    const totals = this.totals()?.byCategory;
    return this.categories()
      .filter((c) => categoryType(c) === 'frozen')
      .map((category) => ({ category, total: totals?.get(category.id) ?? 0 }));
  });

  protected async returnFrozen(category: Category, total: number): Promise<void> {
    const value = await this.io.askAmount({
      title: `Return from ${category.name}`,
      kopecks: null,
      max: total,
      maxMessage: `More than is frozen (${formatUah(total)})`,
    });
    if (value === undefined || value <= 0) return;
    await this.io.save(
      () => this.expenses.add({ amountKopecks: value, categoryId: category.id, date: this.today(), kind: 'return' }),
      `Returned ${formatUah(value)}`,
    );
  }
}
