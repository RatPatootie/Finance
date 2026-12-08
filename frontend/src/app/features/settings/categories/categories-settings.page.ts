import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';
import { categoryBadge, isCategoryIcon } from '../../../core/db/category-icons';
import { CategoryRepository } from '../../../core/db/category.repository';
import { Category, categoryType } from '../../../core/db/models';
import { Toast } from '../../../core/ui/toast';
import { SettingsHeader } from '../settings-header';
import { CategorySheet, CategorySheetData, CategorySheetResult } from './category.sheet';
import { RemoveCategoryData, RemoveCategoryResult, RemoveCategorySheet } from './remove-category.sheet';

@Component({
  selector: 'app-categories-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SettingsHeader],
  templateUrl: './categories-settings.page.html',
  styleUrls: ['../settings-shared.scss', './categories-settings.page.scss'],
})
export class CategoriesSettingsPage {
  private readonly repo = inject(CategoryRepository);
  private readonly sheet = inject(MatBottomSheet);
  private readonly toast = inject(Toast);

  protected readonly categories = this.repo.listed;
  protected readonly badge = categoryBadge;
  protected readonly hasIcon = (c: Category) => isCategoryIcon(c.icon);

  protected isFrozen(c: Category): boolean {
    return categoryType(c) === 'frozen';
  }

  protected async addCategory(): Promise<void> {
    const result = await this.openCategorySheet({});
    if (result === 'added') this.toast.show('Category added');
  }

  protected async editCategory(category: Category): Promise<void> {
    const result = await this.openCategorySheet({ category });
    if (result === 'renamed') this.toast.show('Category saved');
    if (result === 'remove') await this.removeCategory(category);
  }

  private async removeCategory(category: Category): Promise<void> {
    const count = await this.repo.countExpenses(category.id);
    const ref = this.sheet.open<RemoveCategorySheet, RemoveCategoryData, RemoveCategoryResult>(RemoveCategorySheet, {
      data: { category, count },
      ariaLabel: `Remove ${category.name}`,
    });
    if ((await firstValueFrom(ref.afterDismissed())) === 'removed') this.toast.show(`Removed ${category.name}`);
  }

  private openCategorySheet(data: CategorySheetData): Promise<CategorySheetResult> {
    const ref = this.sheet.open<CategorySheet, CategorySheetData, CategorySheetResult>(CategorySheet, {
      data,
      ariaLabel: data.category ? 'Edit category' : 'New category',
    });
    return firstValueFrom(ref.afterDismissed());
  }
}
