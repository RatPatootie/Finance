import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject, InjectionToken, output, signal } from '@angular/core';

export const EMOJI_PICKER_LOADER = new InjectionToken<() => Promise<unknown>>('EMOJI_PICKER_LOADER', {
  providedIn: 'root',
  factory: () => () => import('emoji-picker-element'),
});

interface EmojiClick {
  detail?: { unicode?: string };
}

@Component({
  selector: 'app-emoji-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './emoji-picker.html',
  styleUrl: './emoji-picker.scss',
})
export class EmojiPicker {
  readonly picked = output<string>();
  readonly closed = output<void>();

  protected readonly ready = signal(false);
  protected readonly failed = signal(false);

  constructor() {
    inject(EMOJI_PICKER_LOADER)()
      .then(() => this.ready.set(true))
      .catch((err: unknown) => {
        console.error('Could not load the emoji picker', err);
        this.failed.set(true);
      });
  }

  protected onClick(event: Event): void {
    const unicode = (event as EmojiClick).detail?.unicode;
    if (unicode) this.picked.emit(unicode);
  }
}
