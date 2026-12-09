import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';
import { BudgetService } from '../../../core/budget/budget.service';
import { lastSalary } from '../../../core/budget/salary';
import { formatDayLabel } from '../../../core/date/format';
import { remindsDaily } from '../../../core/db/models';
import { SalaryRepository } from '../../../core/db/salary.repository';
import { SettingsRepository } from '../../../core/db/settings.repository';
import { formatUah } from '../../../core/money/money';
import { DaySheetData, PaydaySheet } from '../payday.sheet';
import { PercentSheet, PercentSheetData } from '../percent.sheet';
import { SettingsHeader } from '../settings-header';
import { SettingsIo } from '../settings-io';
import { SalaryActionsData, SalaryActionsResult, SalaryActionsSheet } from '../../salary/salary-actions.sheet';
import { SalaryFlow } from '../../salary/salary-flow';

@Component({
  selector: 'app-budget-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SettingsHeader],
  templateUrl: './budget-settings.page.html',
  styleUrl: '../settings-shared.scss',
})
export class BudgetSettingsPage {
  private readonly repo = inject(SettingsRepository);
  private readonly budgetService = inject(BudgetService);
  private readonly budget = this.budgetService.budget;
  private readonly salaryFlow = inject(SalaryFlow);
  private readonly salaries = inject(SalaryRepository).salaries;
  private readonly sheet = inject(MatBottomSheet);
  private readonly io = inject(SettingsIo);

  protected readonly settings = this.repo.settings;
  protected readonly share = computed(() => this.settings()?.dailySharePercent ?? null);
  protected readonly money = formatUah;

  protected readonly remindText = computed(() => {
    const s = this.settings();
    return s && !remindsDaily(s) ? 'Once' : 'Every day';
  });
  protected readonly salaryAction = this.budgetService.salaryAction;
  protected readonly last = computed(() => lastSalary(this.salaries() ?? []));
  protected readonly lastText = computed(() => {
    const s = this.last();
    return s ? `${formatUah(s.amountKopecks)} · ${shortDate(s.date)}` : 'None yet';
  });
  protected readonly shortDate = shortDate;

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
      hint: 'Day of the month your salary is due. When you add the salary, early or late, the daily budget carry-over starts again from zero that day. In shorter months the payday moves to the last day.',
    };
    const ref = this.sheet.open<PaydaySheet, DaySheetData, number>(PaydaySheet, { data, ariaLabel: data.title });
    const day = await firstValueFrom(ref.afterDismissed());
    if (day !== undefined) await this.io.save(() => this.repo.setPayday(day), `Payday: day ${day}`);
  }

  protected async toggleReminder(): Promise<void> {
    const daily = !remindsDaily(this.settings() ?? {});
    await this.io.save(() => this.repo.setSalaryRemindDaily(daily), `Salary reminder: ${daily ? 'every day' : 'once'}`);
  }

  protected async addSalary(): Promise<void> {
    const action = this.salaryAction();
    if (action && action.kind !== 'added') await this.salaryFlow.add(action.forPayday);
  }

  protected async editLast(): Promise<void> {
    const s = this.last();
    if (!s) return;
    const data: SalaryActionsData = { title: `Salary ${formatUah(s.amountKopecks)}` };
    const ref = this.sheet.open<SalaryActionsSheet, SalaryActionsData, SalaryActionsResult>(SalaryActionsSheet, { data, ariaLabel: 'Last salary' });
    const choice = await firstValueFrom(ref.afterDismissed());
    if (choice === 'edit') await this.salaryFlow.editAmount(s.id, s.amountKopecks);
    if (choice === 'remove') await this.salaryFlow.remove(s.id);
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

function shortDate(key: string): string {
  return formatDayLabel(key).split(' ').slice(1).join(' ');
}
