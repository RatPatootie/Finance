import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { DayState } from '../../../core/budget/budget';
import { BudgetService } from '../../../core/budget/budget.service';
import { addDays, DateKey } from '../../../core/date/kyiv-date';
import { TodayService } from '../../../core/date/today.service';
import { formatLongDay, formatWeekLabel, startOfWeek, weekDays, weeksBetween } from '../../../core/date/week';
import { ExpenseRepository } from '../../../core/db/expense.repository';
import { Swipe } from '../../../core/ui/swipe';
import { Expense } from '../../../core/db/models';
import { DAY_STATE_TEXT, dayStates } from '../day-states';

interface DaySquare {
  key: DateKey;
  letter: string;
  dayOfMonth: number;
  state: DayState;
  isToday: boolean;
  isFuture: boolean;
  label: string;
}

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

@Component({
  selector: 'app-week-strip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Swipe],
  templateUrl: './week-strip.html',
  styleUrl: './week-strip.scss',
})
export class WeekStrip {
  private readonly expenses = inject(ExpenseRepository);
  private readonly budget = inject(BudgetService);
  private readonly today = inject(TodayService).today;

  readonly selected = input.required<DateKey>();
  readonly selectedChange = output<DateKey>();
  readonly reveal = input(0);
  readonly openMonth = output<void>();

  private readonly currentMonday = computed(() => startOfWeek(this.today()));
  private readonly offset = linkedSignal({
    source: () => ({ day: this.selected(), reveal: this.reveal() }),
    computation: ({ day }) => weeksBetween(this.currentMonday(), startOfWeek(day)),
  });
  protected readonly monday = computed(() => addDays(this.currentMonday(), this.offset() * 7));
  protected readonly label = computed(() => formatWeekLabel(this.monday()));
  protected readonly isCurrentWeek = computed(() => this.offset() >= 0);

  private readonly range = computed(() => `${this.budget.periodStartOf(this.monday())}|${addDays(this.monday(), 6)}`);

  private readonly records = toSignal(
    toObservable(this.range).pipe(
      switchMap((range) => {
        const [from, to] = range.split('|');
        return this.expenses.between$(from, to);
      }),
    ),
    { initialValue: [] as Expense[] },
  );

  protected readonly days = computed<DaySquare[]>(() => {
    const today = this.today();
    const ids = this.budget.ignoredIds();
    const monday = this.monday();
    const lastShown = addDays(monday, 6) < today ? addDays(monday, 6) : today;
    const figures = monday <= today ? this.budget.figures(this.records(), monday, lastShown) : null;
    const keys = weekDays(monday);
    const states = dayStates(keys, this.records(), figures, ids, today);
    return keys.map((key, i) => {
      const isFuture = key > today;
      const state = states.get(key)!;
      return {
        key,
        letter: LETTERS[i],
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
    const blocked = dx < 0 && this.isCurrentWeek();
    this.drag.set(blocked ? dx * 0.15 : dx * 0.6);
  }

  protected previous(): void {
    this.drag.set(0);
    this.enterFrom.set('left');
    this.offset.update((o) => o - 1);
  }

  protected next(): void {
    this.drag.set(0);
    if (this.isCurrentWeek()) return;
    this.enterFrom.set('right');
    this.offset.update((o) => o + 1);
  }

  protected pick(day: DaySquare): void {
    if (!day.isFuture) this.selectedChange.emit(day.key);
  }
}
