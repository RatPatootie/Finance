import { ChangeDetectionStrategy, Component, computed, inject, signal, Signal } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { Category } from '../../core/db/models';
import { CategoryGrid } from './category-grid';

export interface AllCategoriesData {
  categories: Signal<readonly Category[]>;
  active: boolean;
}

@Component({
  selector: 'app-all-categories-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CategoryGrid],
  templateUrl: './all-categories.sheet.html',
  styleUrl: './all-categories.sheet.scss',
})
export class AllCategoriesSheet {
  private readonly ref = inject<MatBottomSheetRef<AllCategoriesSheet, string>>(MatBottomSheetRef);
  protected readonly data = inject<AllCategoriesData>(MAT_BOTTOM_SHEET_DATA);

  protected readonly query = signal('');
  protected readonly shown = computed(() => {
    const q = this.query().trim().toLocaleLowerCase();
    const all = this.data.categories();
    return q ? all.filter((c) => c.name.toLocaleLowerCase().includes(q)) : all;
  });

  protected pick(id: string): void {
    if (this.data.active) this.ref.dismiss(id);
  }

  protected close(): void {
    this.ref.dismiss(undefined);
  }
}
