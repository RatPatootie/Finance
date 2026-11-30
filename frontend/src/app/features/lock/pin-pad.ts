import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { KeypadKey } from '../../core/money/keypad';
import { Keypad } from '../expense-entry/keypad';

@Component({
  selector: 'app-pin-pad',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Keypad],
  templateUrl: './pin-pad.html',
  styleUrl: './pin-pad.scss',
})
export class PinPad {
  readonly digits = model('');
  readonly length = input<number | null>(null);
  readonly disabled = input(false);
  readonly entered = output<string>();

  protected readonly slots = computed(() => {
    const filled = this.digits().length;
    const total = this.length() ?? Math.max(4, Math.min(6, filled + (filled < 6 ? 1 : 0)));
    return Array.from({ length: total }, (_, i) => i < filled);
  });
  protected readonly canFinish = computed(() => this.length() === null && this.digits().length >= 4);

  protected onKey(key: KeypadKey): void {
    if (this.disabled() || key === '.') return;
    if (key === 'back') {
      this.digits.update((d) => d.slice(0, -1));
      return;
    }
    const max = this.length() ?? 6;
    if (this.digits().length >= max) return;
    this.digits.update((d) => d + key);
    if (this.length() !== null && this.digits().length === this.length()) this.entered.emit(this.digits());
  }

  protected finish(): void {
    if (this.canFinish()) this.entered.emit(this.digits());
  }
}
