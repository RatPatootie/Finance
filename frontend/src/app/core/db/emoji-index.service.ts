import { Injectable, InjectionToken, inject, signal } from '@angular/core';
import { buildEmojiIndex, EmojiIndex, EmojiIndexFile } from './icon-suggest';

export const EMOJI_INDEX_URL = '/emoji/suggest-index.json';

export const EMOJI_INDEX_FETCH = new InjectionToken<(url: string) => Promise<EmojiIndexFile>>('EMOJI_INDEX_FETCH', {
  providedIn: 'root',
  factory: () => async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as EmojiIndexFile;
  },
});

@Injectable({ providedIn: 'root' })
export class EmojiIndexService {
  private readonly fetchIndex = inject(EMOJI_INDEX_FETCH);
  private loading?: Promise<void>;
  readonly index = signal<EmojiIndex | undefined>(undefined);

  load(): Promise<void> {
    this.loading ??= this.fetchIndex(EMOJI_INDEX_URL)
      .then((file) => this.index.set(buildEmojiIndex(file)))
      .catch((err: unknown) => {
        this.loading = undefined;
        console.warn('Emoji suggestions use the built-in list only', err);
      });
    return this.loading;
  }
}
