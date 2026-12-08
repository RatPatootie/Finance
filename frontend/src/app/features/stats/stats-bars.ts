import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { formatUah } from '../../core/money/money';
import { formatDayLabel } from '../../core/date/format';
import { DailyBar } from '../../core/stats/stats';

const STEP = 10;
const HEIGHT = 100;
const TOP = 4;

@Component({
  selector: 'app-stats-bars',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stats-bars.html',
  styleUrl: './stats-bars.scss',
})
export class StatsBars {
  readonly bars = input.required<readonly DailyBar[]>();

  protected readonly width = computed(() => this.bars().length * STEP);
  protected readonly height = HEIGHT;

  private readonly max = computed(() =>
    Math.max(1, ...this.bars().map((b) => Math.max(b.spent, b.state === 'future' ? 0 : (b.limit ?? 0)))),
  );

  private y(value: number): number {
    return HEIGHT - (value / this.max()) * (HEIGHT - TOP);
  }

  protected readonly rects = computed(() =>
    this.bars()
      .map((b, i) => ({ ...b, x: i * STEP + 1.5, y: this.y(b.spent), h: HEIGHT - this.y(b.spent) }))
      .filter((b) => b.state !== 'future'),
  );

  protected readonly limitPath = computed(() => {
    const points = this.bars()
      .map((b, i) => (b.limit === null ? null : `${i * STEP} ${this.y(b.limit)} ${(i + 1) * STEP} ${this.y(b.limit)}`))
      .filter((p) => p !== null);
    return points.length ? `M ${points.join(' L ')}` : null;
  });

  protected readonly firstLabel = computed(() => this.dayNumber(this.bars()[0]?.day));
  protected readonly lastLabel = computed(() => this.dayNumber(this.bars().at(-1)?.day));

  protected readonly summary = computed(() => {
    const shown = this.bars().filter((b) => b.state !== 'future');
    const limit = shown.at(-1)?.limit ?? null;
    if (limit === null) return `Spending by day for ${shown.length} days, no daily limit set`;
    const over = shown.filter((b) => b.state === 'over').length;
    return `Spending by day: ${over} of ${shown.length} days over the daily limit of ${formatUah(limit)}`;
  });

  private dayNumber(day: string | undefined): string {
    return day ? formatDayLabel(day).split(' ').slice(1).join(' ') : '';
  }
}
