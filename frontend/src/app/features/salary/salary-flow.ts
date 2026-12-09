import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { catchError, concatMap, EMPTY, firstValueFrom } from 'rxjs';
import { BudgetService } from '../../core/budget/budget.service';
import { DateKey } from '../../core/date/kyiv-date';
import { TodayService } from '../../core/date/today.service';
import { remindsDaily } from '../../core/db/models';
import { SalaryRepository } from '../../core/db/salary.repository';
import { MAX_SETTING_KOPECKS, SettingsRepository } from '../../core/db/settings.repository';
import { formatUah } from '../../core/money/money';
import { Toast } from '../../core/ui/toast';
import { AmountSheet, AmountSheetData } from '../settings/amount.sheet';
import { PromptStore, shouldPrompt } from './salary-prompt-state';
import { SalaryPromptData, SalaryPromptSheet } from './salary-prompt.sheet';

export const SALARY_UNDO_MS = 6000;

@Injectable({ providedIn: 'root' })
export class SalaryFlow {
  private readonly sheet = inject(MatBottomSheet);
  private readonly toast = inject(Toast);
  private readonly salaries = inject(SalaryRepository);
  private readonly settings = inject(SettingsRepository).settings;
  private readonly budget = inject(BudgetService);
  private readonly today = inject(TodayService).today;
  private readonly store = new PromptStore(inject(DOCUMENT).defaultView?.localStorage);
  private open = false;

  async promptIfDue(): Promise<void> {
    const pending = this.budget.pendingPayday();
    const settings = this.settings();
    if (this.open || !settings) return;
    const today = this.today();
    if (!shouldPrompt(pending, today, remindsDaily(settings), this.store.read())) return;
    this.store.markShown(pending!, today);
    this.open = true;
    try {
      const ref = this.sheet.open<SalaryPromptSheet, SalaryPromptData, 'add'>(SalaryPromptSheet, {
        data: { payday: pending! },
        ariaLabel: 'Salary',
      });
      if ((await firstValueFrom(ref.afterDismissed())) === 'add') await this.add(pending!);
    } finally {
      this.open = false;
    }
  }

  async add(forPayday: DateKey): Promise<boolean> {
    const amount = await this.askAmount('Salary', this.settings()?.monthlyIncomeKopecks || null);
    if (amount === undefined) return false;
    let id: string;
    try {
      id = (await this.salaries.add({ amountKopecks: amount, date: this.today(), forPayday })).id;
    } catch (err) {
      console.error('Could not add salary', err);
      this.toast.show("Couldn't save. Try again.", 'OK', 4000);
      return false;
    }
    this.toast
      .show(`Salary added: ${formatUah(amount)}`, 'Undo', SALARY_UNDO_MS)
      .onAction()
      .pipe(
        concatMap(async () => {
          await this.salaries.remove(id);
          this.store.reset();
        }),
        catchError((err) => {
          console.error('Could not undo salary', err);
          this.toast.show("Couldn't undo.", 'OK', 4000);
          return EMPTY;
        }),
      )
      .subscribe();
    return true;
  }

  async editAmount(id: string, current: number): Promise<void> {
    const amount = await this.askAmount('Salary amount', current);
    if (amount === undefined) return;
    await this.save(() => this.salaries.updateAmount(id, amount), 'Salary updated');
  }

  async remove(id: string): Promise<void> {
    await this.save(() => this.salaries.remove(id), 'Salary removed');
    this.store.reset();
  }

  private async askAmount(title: string, kopecks: number | null): Promise<number | undefined> {
    const data: AmountSheetData = { title, kopecks, max: MAX_SETTING_KOPECKS, maxMessage: 'Too large' };
    const ref = this.sheet.open<AmountSheet, AmountSheetData, number>(AmountSheet, { data, ariaLabel: title });
    return firstValueFrom(ref.afterDismissed());
  }

  private async save(write: () => Promise<unknown>, message: string): Promise<void> {
    try {
      await write();
      this.toast.show(message);
    } catch (err) {
      console.error('Could not change salary', err);
      this.toast.show("Couldn't save. Try again.", 'OK', 4000);
    }
  }
}
