import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BudgetService } from '../../../core/budget/budget.service';
import { CategoryRepository } from '../../../core/db/category.repository';
import { formatUah } from '../../../core/money/money';
import { Swipe, SwipeDirection } from '../../../core/ui/swipe';

@Component({
  selector: 'app-budget-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Swipe],
  templateUrl: './budget-card.html',
  styleUrl: './budget-card.scss',
})
export class BudgetCard {
  private readonly budgetService = inject(BudgetService);
  private readonly router = inject(Router);

  protected readonly money = formatUah;
  protected readonly budget = this.budgetService.budget;
  private readonly categories = inject(CategoryRepository);
  protected readonly pay = this.budgetService.paySummary;
  protected readonly angle = signal(0);
  protected readonly drag = signal(0);
  protected readonly flipped = computed(() => Math.abs(this.angle() / 180) % 2 === 1);

  protected readonly shownBalance = computed(() => {
    const b = this.budget();
    return b ? b.balance - b.frozen : 0;
  });
  protected readonly usedPercent = computed(() => {
    const b = this.budget();
    if (!b || b.available === null) return 0;
    if (b.available <= 0) return 100;
    return Math.min(100, Math.round((b.spentToday / b.available) * 1000) / 10);
  });
  protected readonly timePercent = computed(() => {
    const p = this.pay();
    return p ? Math.round((p.daysPassed / p.daysTotal) * 100) : 0;
  });
  protected readonly moneyPercent = computed(() => {
    const p = this.pay();
    if (!p || p.budget === null) return 0;
    if (p.budget <= 0) return 100;
    return Math.min(100, Math.round((p.spent / p.budget) * 100));
  });
  protected readonly top = computed(() => {
    const top = this.pay()?.top ?? [];
    const max = top[0]?.amount ?? 0;
    return top.map((t) => ({
      name: this.categories.byId(t.categoryId)?.name ?? '—',
      amount: t.amount,
      percent: max > 0 ? Math.round((t.amount / max) * 100) : 0,
    }));
  });

  protected onDrag(dx: number): void {
    this.drag.set(Math.max(-150, Math.min(150, dx * 0.6)));
  }

  // The angle keeps growing instead of toggling 0/180, so the card always turns the way the finger went.
  protected flip(direction: SwipeDirection): void {
    this.drag.set(0);
    this.angle.update((a) => a + (direction === 'right' ? 180 : -180));
  }

  protected openSettings(event: Event): void {
    event.stopPropagation();
    void this.router.navigateByUrl('/settings/budget');
  }
}
