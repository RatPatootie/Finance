import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { switchMap } from 'rxjs';
import { DayState } from '../../../core/budget/budget';
import { BudgetService } from '../../../core/budget/budget.service';
import { DateKey } from '../../../core/date/kyiv-date';
import { addMonths, formatMonthTitle, monthDays, startOfMonth } from '../../../core/date/month';
import { TodayService } from '../../../core/date/today.service';
import { formatLongDay, startOfWeek, weekDays } from '../../../core/date/week';
import { ExpenseRepository } from '../../../core/db/expense.repository';
import { Expense } from '../../../core/db/models';
import { Swipe } from '../../../core/ui/swipe';
import { DAY_STATE_TEXT, dayStates } from '../day-states';

export interface MonthSheetData {
  chosen: DateKey;
}

interface MonthCell {
  key: DateKey;
  dayOfMonth: number;
  state: DayState;
  isToday: boolean;
  isFuture: boolean;
  label: string;
}

export const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

@Component({
  selector: 'app-month-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Swipe],
  templateUrl: './month-sheet.html',
  styleUrl: './month-sheet.scss',
})
export class MonthSheet {
  private readonly ref = inject<MatBottomSheetRef<MonthSheet, DateKey>>(MatBottomSheetRef);
  private readonly expenses = inject(ExpenseRepository);
  private readonly budget = inject(BudgetService);
  private readonly today = inject(TodayService).today;
  protected readonly chosen = inject<MonthSheetData>(MAT_BOTTOM_SHEET_DATA).chosen;

  protected readonly weekdays = WEEKDAYS;
  protected readonly month = signal(startOfMonth(this.chosen));
  private readonly currentMonth = computed(() => startOfMonth(this.today()));
  protected readonly isCurrentMonth = computed(() => this.month() >= this.currentMonth());
  protected readonly title = computed(() => formatMonthTitle(this.month()));

  private readonly keys = computed(() => monthDays(this.month()));
  protected readonly blanks = computed(() => {
    const first = this.month();
    return Array.from({ length: weekDays(startOfWeek(first)).indexOf(first) });
  });

  private readonly range = computed(() => `${this.budget.periodStartOf(this.month())}|${this.keys().at(-1)}`);
  private readonly records = toSignal(
    toObservable(this.range).pipe(
      switchMap((range) => {
        const [from, to] = range.split('|');
        return this.expenses.between$(from, to);
      }),
    ),
    { initialValue: [] as Expense[] },
  );

  protected readonly cells = computed<MonthCell[]>(() => {
    const today = this.today();
    const keys = this.keys();
    const first = keys[0];
    const last = keys.at(-1)! < today ? keys.at(-1)! : today;
    const figures = first <= today ? this.budget.figures(this.records(), first, last) : null;
    const states = dayStates(keys, this.records(), figures, this.budget.ignoredIds(), today);
    return keys.map((key) => {
      const isFuture = key > today;
      const state = states.get(key)!;
      return {
        key,
        dayOfMonth: Number(key.slice(8)),
        state,
        isToday: key === today,
        isFuture,
        label: `${formatLongDay(key)}, ${isFuture ? 'upcoming' : DAY_STATE_TEXT[state]}`,
      };
    });
  });

  protected readonly drag = signal(0);
  protected readonly enterFrom = signal<'left' | 'right' | null>(null);

  protected onDrag(dx: number): void {
    const blocked = dx < 0 && this.isCurrentMonth();
    this.drag.set(blocked ? dx * 0.15 : dx * 0.6);
  }

  protected previous(): void {
    this.drag.set(0);
    this.enterFrom.set('left');
    this.month.update((m) => addMonths(m, -1));
  }

  protected next(): void {
    this.drag.set(0);
    if (this.isCurrentMonth()) return;
    this.enterFrom.set('right');
    this.month.update((m) => addMonths(m, 1));
  }

  protected pick(cell: MonthCell): void {
    if (!cell.isFuture) this.ref.dismiss(cell.key);
  }
}
