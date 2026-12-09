import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { CATEGORY_ICONS, isCategoryIcon } from '../../../core/db/category-icons';
import { CategoryNameError, CategoryNameProblem, CategoryRepository } from '../../../core/db/category.repository';
import { EmojiIndexService } from '../../../core/db/emoji-index.service';
import { suggestIcon } from '../../../core/db/icon-suggest';
import { Category, CATEGORY_NAME_MAX, CategoryType, categoryType, countsInBudget } from '../../../core/db/models';
import { EmojiPicker } from './emoji-picker';

export interface CategorySheetData {
  category?: Category;
}

export type CategorySheetResult = 'added' | 'renamed' | 'remove' | undefined;

const MESSAGES: Record<CategoryNameProblem, string> = {
  empty: 'Enter a name',
  'too-long': `Use ${CATEGORY_NAME_MAX} characters or fewer`,
  duplicate: 'This name is already used',
};

@Component({
  selector: 'app-category-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmojiPicker],
  templateUrl: './category.sheet.html',
  styleUrl: './category.sheet.scss',
})
export class CategorySheet {
  private readonly ref = inject<MatBottomSheetRef<CategorySheet, CategorySheetResult>>(MatBottomSheetRef);
  private readonly repo = inject(CategoryRepository);
  private readonly emojiIndex = inject(EmojiIndexService);
  protected readonly category = inject<CategorySheetData>(MAT_BOTTOM_SHEET_DATA).category;

  protected readonly maxLength = CATEGORY_NAME_MAX;
  protected readonly name = signal(this.category?.name ?? '');
  protected readonly type = signal<CategoryType>(this.category ? categoryType(this.category) : 'normal');
  protected readonly inBudget = signal(this.category ? countsInBudget(this.category) : true);
  private readonly chosen = signal<string | undefined>(isCategoryIcon(this.category?.icon) ? this.category?.icon : undefined);
  private readonly picked = signal(false);
  private readonly others = computed(() => this.repo.listed().filter((c) => c.id !== this.category?.id));
  private readonly suggestion = computed(() => suggestIcon(this.name(), this.others(), this.emojiIndex.index()));

  protected readonly icon = computed(() => (this.category || this.picked() ? this.chosen() : this.suggestion()));
  protected readonly editSuggestion = computed(() => (this.category && this.chosen() === undefined ? this.suggestion() : undefined));
  protected readonly icons = computed(() => {
    const icon = this.icon();
    return icon && !CATEGORY_ICONS.includes(icon) ? [icon, ...CATEGORY_ICONS] : CATEGORY_ICONS;
  });
  protected readonly showAll = signal(false);
  protected readonly error = signal('');
  protected readonly saving = signal(false);

  constructor() {
    void this.emojiIndex.load();
  }

  protected pick(icon: string | undefined): void {
    this.chosen.set(icon);
    this.picked.set(true);
    this.showAll.set(false);
  }

  protected onInput(value: string): void {
    this.name.set(value);
    this.error.set('');
  }

  protected async save(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      if (this.category) {
        await this.repo.rename(this.category.id, this.name());
        if (this.type() === 'normal') await this.repo.setInDailyBudget(this.category.id, this.inBudget());
        await this.repo.setIcon(this.category.id, this.icon());
        this.ref.dismiss('renamed');
      } else {
        await this.repo.add(this.name(), this.type(), this.inBudget(), this.icon());
        this.ref.dismiss('added');
      }
    } catch (err) {
      this.saving.set(false);
      if (err instanceof CategoryNameError) {
        this.error.set(MESSAGES[err.problem]);
      } else {
        console.error('Could not save category', err);
        this.error.set("Couldn't save. Try again.");
      }
    }
  }

  protected remove(): void {
    this.ref.dismiss('remove');
  }

  protected cancel(): void {
    this.ref.dismiss(undefined);
  }
}
