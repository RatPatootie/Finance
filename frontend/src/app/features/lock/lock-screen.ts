import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { CLOCK } from '../../core/date/clock';
import { AppLock } from '../../core/security/app-lock';
import { PinPad } from './pin-pad';

@Component({
  selector: 'app-lock-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PinPad],
  templateUrl: './lock-screen.html',
  styleUrl: './lock-screen.scss',
})
export class LockScreen implements OnInit {
  protected readonly lock = inject(AppLock);
  private readonly clock = inject(CLOCK);

  protected readonly digits = signal('');
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  private readonly now = signal(this.clock().getTime());

  protected readonly secondsLeft = computed(() => Math.max(0, Math.ceil((this.lock.blockedUntil() - this.now()) / 1000)));

  constructor() {
    const timer = setInterval(() => this.now.set(this.clock().getTime()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  ngOnInit(): void {
    if (this.lock.hasPasskey()) void this.useFaceId(true);
  }

  protected async onPin(pin: string): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    const result = await this.lock.checkPin(pin);
    this.busy.set(false);
    this.now.set(this.clock().getTime());
    this.digits.set('');
    if (result === 'wrong') this.error.set('Wrong PIN');
    else if (result === 'blocked') this.error.set('');
  }

  // iOS can refuse a Face ID prompt that wasn't started by a tap, so a failed automatic try stays silent.
  protected async useFaceId(automatic = false): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    const ok = await this.lock.checkPasskey();
    this.busy.set(false);
    if (!ok && !automatic) this.error.set("Face ID didn't work. Use your PIN.");
  }
}
