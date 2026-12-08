import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { categoryBadge, isCategoryIcon } from '../../core/db/category-icons';
import { Category, categoryType } from '../../core/db/models';

// aria-disabled instead of disabled: a fast tap right after typing can land before the DOM re-renders.
@Component({
  selector: 'app-category-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './category-grid.html',
  styleUrl: './category-grid.scss',
})
export class CategoryGrid {
  readonly categories = input.required<readonly Category[]>();
  readonly disabled = input(false);
  readonly selectedId = input<string | undefined>(undefined);
  readonly showMore = input(false);
  readonly emptyText = input('No categories');
  readonly picked = output<string>();
  readonly more = output<void>();

  protected readonly badge = categoryBadge;
  protected readonly hasIcon = (c: Category) => isCategoryIcon(c.icon);

  protected isFrozen(c: Category): boolean {
    return categoryType(c) === 'frozen';
  }
}
