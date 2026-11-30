import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { PinPad } from '../../lock/pin-pad';

export interface SetPinData {
  title: string;
  warn: boolean;
}

@Component({
  selector: 'app-set-pin-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PinPad],
  templateUrl: './set-pin.sheet.html',
  styleUrl: './lock-sheets.scss',
})
export class SetPinSheet {
  private readonly ref = inject<MatBottomSheetRef<SetPinSheet, string>>(MatBottomSheetRef);
  protected readonly data = inject<SetPinData>(MAT_BOTTOM_SHEET_DATA);

  protected readonly first = signal<string | null>(null);
  protected readonly digits = signal('');
  protected readonly error = signal('');

  protected onEntered(pin: string): void {
    const first = this.first();
    if (first === null) {
      this.first.set(pin);
      this.digits.set('');
      this.error.set('');
      return;
    }
    if (pin === first) {
      this.ref.dismiss(pin);
      return;
    }
    this.first.set(null);
    this.digits.set('');
    this.error.set("The PINs don't match. Try again.");
  }

  protected cancel(): void {
    this.ref.dismiss(undefined);
  }
}
