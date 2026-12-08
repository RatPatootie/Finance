import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CategoryShare } from '../../core/stats/stats';
import { formatUah } from '../../core/money/money';

export const SLICE_COUNT = 6;

interface Slice {
  name: string;
  colour: number;
  length: number;
  offset: number;
}

@Component({
  selector: 'app-stats-donut',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stats-donut.html',
  styleUrl: './stats-donut.scss',
})
export class StatsDonut {
  readonly shares = input.required<readonly CategoryShare[]>();
  readonly total = input.required<number>();

  protected readonly totalText = computed(() => formatUah(this.total()));

  protected readonly slices = computed<Slice[]>(() => {
    const shares = this.shares();
    const sum = shares.reduce((s, c) => s + c.amount, 0);
    if (sum === 0) return [];
    const top = shares.slice(0, SLICE_COUNT).map((s, i) => ({ name: s.name, amount: s.amount, colour: i }));
    const rest = shares.slice(SLICE_COUNT).reduce((s, c) => s + c.amount, 0);
    if (rest > 0) top.push({ name: 'Other', amount: rest, colour: SLICE_COUNT });
    let offset = 0;
    return top.map((s) => {
      const length = (s.amount / sum) * 100;
      const slice = { name: s.name, colour: s.colour, length, offset };
      offset += length;
      return slice;
    });
  });

  protected readonly summary = computed(
    () => `Spending by category: ${this.shares().map((s) => `${s.name} ${s.percent} %`).join(', ')}`,
  );
}
