import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { AppLock } from '../../../core/security/app-lock';
import { PinPad } from '../../lock/pin-pad';

@Component({
  selector: 'app-confirm-lock-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PinPad],
  templateUrl: './confirm-lock.sheet.html',
  styleUrl: './lock-sheets.scss',
})
export class ConfirmLockSheet {
  private readonly ref = inject<MatBottomSheetRef<ConfirmLockSheet, boolean>>(MatBottomSheetRef);
  protected readonly title = inject<string>(MAT_BOTTOM_SHEET_DATA);
  protected readonly lock = inject(AppLock);

  protected readonly digits = signal('');
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  protected async onPin(pin: string): Promise<void> {
    this.busy.set(true);
    const result = await this.lock.checkPin(pin);
    this.busy.set(false);
    this.digits.set('');
    if (result === 'ok') this.ref.dismiss(true);
    else this.error.set(result === 'blocked' ? 'Too many wrong PINs. Try again later.' : 'Wrong PIN');
  }

  protected async useFaceId(): Promise<void> {
    this.busy.set(true);
    const ok = await this.lock.checkPasskey();
    this.busy.set(false);
    if (ok) this.ref.dismiss(true);
    else this.error.set("Face ID didn't work. Use your PIN.");
  }

  protected cancel(): void {
    this.ref.dismiss(undefined);
  }
}
