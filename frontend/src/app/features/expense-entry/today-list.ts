import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { CategoryRepository } from '../../core/db/category.repository';
import { categoryType, countsInBudget, Expense } from '../../core/db/models';
import { formatKyivTime } from '../../core/date/format';
import { formatUah } from '../../core/money/money';
import { Swipe, SwipeDirection } from '../../core/ui/swipe';

let nextListId = 0;

@Component({
  selector: 'app-today-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Swipe],
  templateUrl: './today-list.html',
  styleUrl: './today-list.scss',
})
export class TodayList {
  private readonly categories = inject(CategoryRepository);

  readonly expenses = input.required<readonly Expense[]>();
  readonly heading = input('Today');
  readonly emptyText = input('Nothing spent today yet.');
  protected readonly headingId = `list-heading-${nextListId++}`;
  readonly total = input.required<number>();
  readonly showTotal = input(true);
  readonly dayLeft = input<number | null>(null);
  readonly limit = input<number | null>(null);
  readonly edit = output<Expense>();

  protected readonly expanded = signal(false);
  protected readonly visible = computed(() => {
    const all = this.expenses();
    const max = this.limit();
    return max === null || this.expanded() ? all : all.slice(0, max);
  });
  protected readonly canToggle = computed(() => {
    const max = this.limit();
    return max !== null && this.expenses().length > max;
  });
  readonly remove = output<Expense>();

  protected readonly money = formatUah;
  protected readonly time = formatKyivTime;

  protected readonly draggingId = signal<string | null>(null);
  private readonly dragX = signal(0);

  protected offset(id: string): string | null {
    return this.draggingId() === id && this.dragX() !== 0 ? `translateX(${this.dragX()}px)` : null;
  }

  protected drag(id: string, dx: number): void {
    this.draggingId.set(id);
    this.dragX.set(Math.min(0, dx));
  }

  protected release(): void {
    this.draggingId.set(null);
    this.dragX.set(0);
  }

  protected swiped(e: Expense, direction: SwipeDirection): void {
    this.release();
    if (direction === 'left') this.remove.emit(e);
  }

  protected kind(e: Expense): 'spend' | 'freeze' | 'return' | 'outside' {
    const category = this.categories.byId(e.categoryId);
    if (!category) return 'spend';
    if (categoryType(category) === 'frozen') return e.kind === 'return' ? 'return' : 'freeze';
    return countsInBudget(category) ? 'spend' : 'outside';
  }

  protected categoryName(e: Expense): string {
    return this.categories.byId(e.categoryId)?.name ?? '—';
  }
}
