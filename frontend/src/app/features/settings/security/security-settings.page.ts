import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';
import { AppLock } from '../../../core/security/app-lock';
import { passkeySupported } from '../../../core/security/passkey';
import { Toast } from '../../../core/ui/toast';
import { ConfirmLockSheet } from '../lock/confirm-lock.sheet';
import { SetPinData, SetPinSheet } from '../lock/set-pin.sheet';
import { SettingsHeader } from '../settings-header';
import { SettingsIo } from '../settings-io';

@Component({
  selector: 'app-security-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SettingsHeader],
  templateUrl: './security-settings.page.html',
  styleUrl: '../settings-shared.scss',
})
export class SecuritySettingsPage {
  private readonly sheet = inject(MatBottomSheet);
  private readonly toast = inject(Toast);
  private readonly io = inject(SettingsIo);
  protected readonly lock = inject(AppLock);
  protected readonly passkeyAvailable = signal(false);

  constructor() {
    void passkeySupported().then((ok) => this.passkeyAvailable.set(ok));
  }

  protected async toggleLock(): Promise<void> {
    if (this.lock.status() === 'off') {
      const pin = await this.askNewPin('Set a PIN', true);
      if (!pin) return;
      await this.io.save(() => this.lock.enable(pin), 'App lock is on');
      return;
    }
    if (await this.confirmLock('Turn off app lock')) {
      this.lock.disable();
      this.toast.show('App lock is off');
    }
  }

  protected async toggleFaceId(): Promise<void> {
    if (this.lock.hasPasskey()) {
      if (await this.confirmLock('Remove Face ID')) {
        this.lock.removePasskey();
        this.toast.show('Face ID removed');
      }
      return;
    }
    if (!(await this.confirmLock('Add Face ID'))) return;
    try {
      await this.lock.addPasskey();
      this.toast.show('Face ID added');
    } catch (err) {
      console.error('Could not add a passkey', err);
      this.toast.show("Couldn't add Face ID.", 'OK', 4000);
    }
  }

  protected async changePin(): Promise<void> {
    if (!(await this.confirmLock('Change PIN'))) return;
    const pin = await this.askNewPin('New PIN', false);
    if (pin) await this.io.save(() => this.lock.changePin(pin), 'PIN changed');
  }

  protected lockNow(): void {
    this.lock.lockNow();
  }

  private askNewPin(title: string, warn: boolean): Promise<string | undefined> {
    const ref = this.sheet.open<SetPinSheet, SetPinData, string>(SetPinSheet, { data: { title, warn }, ariaLabel: title });
    return firstValueFrom(ref.afterDismissed());
  }

  private async confirmLock(title: string): Promise<boolean> {
    const ref = this.sheet.open<ConfirmLockSheet, string, boolean>(ConfirmLockSheet, { data: title, ariaLabel: title });
    return (await firstValueFrom(ref.afterDismissed())) === true;
  }
}
