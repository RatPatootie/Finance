import { DOCUMENT } from '@angular/common';
import { inject, Injectable, InjectionToken } from '@angular/core';

export interface ShareEnv {
  canShare(data: ShareData): boolean;
  share(data: ShareData): Promise<void>;
  download(file: File): void;
}

export const SHARE_ENV = new InjectionToken<ShareEnv>('SHARE_ENV', {
  providedIn: 'root',
  factory: () => {
    const doc = inject(DOCUMENT);
    const nav = doc.defaultView?.navigator;
    return {
      canShare: (data) => !!nav?.canShare?.(data),
      share: (data) => nav!.share(data),
      download: (file) => {
        const url = URL.createObjectURL(file);
        const a = doc.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      },
    };
  },
});

export type ShareResult = 'shared' | 'downloaded' | 'cancelled';

@Injectable({ providedIn: 'root' })
export class FileSharer {
  private readonly env = inject(SHARE_ENV);

  async shareOrDownload(file: File): Promise<ShareResult> {
    if (!this.env.canShare({ files: [file] })) {
      this.env.download(file);
      return 'downloaded';
    }
    try {
      await this.env.share({ files: [file] });
      return 'shared';
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return 'cancelled';
      throw err;
    }
  }
}
