import { inject, Injectable } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';
import { Toast } from '../../core/ui/toast';
import { AmountSheet, AmountSheetData } from './amount.sheet';

@Injectable({ providedIn: 'root' })
export class SettingsIo {
  private readonly sheet = inject(MatBottomSheet);
  private readonly toast = inject(Toast);

  askAmount(data: AmountSheetData): Promise<number | undefined> {
    const ref = this.sheet.open<AmountSheet, AmountSheetData, number>(AmountSheet, { data, ariaLabel: data.title });
    return firstValueFrom(ref.afterDismissed());
  }

  async save(write: () => Promise<unknown>, message: string): Promise<void> {
    try {
      await write();
      this.toast.show(message);
    } catch (err) {
      console.error('Could not save settings', err);
      this.toast.show("Couldn't save. Try again.", 'OK', 4000);
    }
  }
}
