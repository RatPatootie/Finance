import { DateKey } from '../../core/date/kyiv-date';

export interface PromptState {
  forPayday: DateKey;
  lastShownDay: DateKey;
}

export function shouldPrompt(pending: DateKey | null, today: DateKey, remindDaily: boolean, state: PromptState | null): boolean {
  if (!pending) return false;
  if (!state || state.forPayday !== pending) return true;
  if (state.lastShownDay === today) return false;
  return remindDaily;
}

const KEY = 'finance.salaryPrompt';

export class PromptStore {
  constructor(private readonly storage: Storage | undefined) {}

  read(): PromptState | null {
    try {
      const raw = this.storage?.getItem(KEY);
      return raw ? (JSON.parse(raw) as PromptState) : null;
    } catch {
      return null;
    }
  }

  markShown(forPayday: DateKey, today: DateKey): void {
    this.storage?.setItem(KEY, JSON.stringify({ forPayday, lastShownDay: today }));
  }

  reset(): void {
    this.storage?.removeItem(KEY);
  }
}
