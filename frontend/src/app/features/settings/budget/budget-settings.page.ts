import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';
import { BudgetService } from '../../../core/budget/budget.service';
import { SettingsRepository } from '../../../core/db/settings.repository';
import { formatUah } from '../../../core/money/money';
import { DaySheetData, PaydaySheet } from '../payday.sheet';
import { PercentSheet, PercentSheetData } from '../percent.sheet';
import { SettingsHeader } from '../settings-header';
import { SettingsIo } from '../settings-io';

@Component({
  selector: 'app-budget-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SettingsHeader],
  templateUrl: './budget-settings.page.html',
  styleUrl: '../settings-shared.scss',
})
export class BudgetSettingsPage {
  private readonly repo = inject(SettingsRepository);
  private readonly budget = inject(BudgetService).budget;
  private readonly sheet = inject(MatBottomSheet);
  private readonly io = inject(SettingsIo);

  protected readonly settings = this.repo.settings;
  protected readonly share = computed(() => this.settings()?.dailySharePercent ?? null);
  protected readonly money = formatUah;

  // The current (derived) balance, which is what the user compares with the bank.
  protected readonly balance = computed(() => this.budget()?.balance ?? null);
  protected readonly balanceText = computed(() => {
    const b = this.balance();
    return b === null ? 'Not set' : formatUah(b);
  });

  protected async editBalance(): Promise<void> {
    const value = await this.io.askAmount({ title: 'Balance now', kopecks: this.balance() });
    if (value !== undefined) await this.io.save(() => this.repo.setBalance(value), 'Balance saved');
  }

  protected async editIncome(): Promise<void> {
    const current = this.settings()?.monthlyIncomeKopecks ?? 0;
    const value = await this.io.askAmount({ title: 'Monthly income', kopecks: current });
    if (value !== undefined) await this.io.save(() => this.repo.setMonthlyIncome(value), 'Income saved');
  }

  protected async editPayday(): Promise<void> {
    const data: DaySheetData = {
      day: this.settings()?.payday ?? 1,
      title: 'Payday',
      hint: 'Day of the month your income arrives. The daily budget carry-over starts again from zero that day. In shorter months it moves to the last day.',
    };
    const ref = this.sheet.open<PaydaySheet, DaySheetData, number>(PaydaySheet, { data, ariaLabel: data.title });
    const day = await firstValueFrom(ref.afterDismissed());
    if (day !== undefined) await this.io.save(() => this.repo.setPayday(day), `Payday: day ${day}`);
  }

  protected async editShare(): Promise<void> {
    const ref = this.sheet.open<PercentSheet, PercentSheetData, number>(PercentSheet, {
      data: { title: 'Daily share of income', percent: this.share() },
      ariaLabel: 'Daily share of income',
    });
    const percent = await firstValueFrom(ref.afterDismissed());
    if (percent !== undefined) await this.io.save(() => this.repo.setDailyShare(percent), `Daily share: ${percent} %`);
  }
}
