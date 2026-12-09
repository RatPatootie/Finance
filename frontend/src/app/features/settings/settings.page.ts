import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BudgetService } from '../../core/budget/budget.service';
import { CategoryRepository } from '../../core/db/category.repository';
import { categoryType } from '../../core/db/models';
import { formatUah } from '../../core/money/money';
import { AppLock } from '../../core/security/app-lock';
import { StorageStatus } from '../../core/storage/storage-status';
import { SettingsHeader } from './settings-header';

interface Section {
  id: 'budget' | 'categories' | 'frozen' | 'security' | 'data';
  name: string;
  summary: string;
  unset?: boolean;
}

@Component({
  selector: 'app-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SettingsHeader],
  templateUrl: './settings.page.html',
  styleUrls: ['./settings-shared.scss', './settings.page.scss'],
})
export class SettingsPage {
  private readonly router = inject(Router);
  private readonly budgetService = inject(BudgetService);
  private readonly categories = inject(CategoryRepository).listed;
  private readonly lock = inject(AppLock);
  private readonly storage = inject(StorageStatus);

  constructor() {
    void this.storage.persisted();
  }

  protected readonly sections = computed<Section[]>(() => {
    const balance = this.budgetService.budget()?.balance ?? null;
    const hasFrozen = this.categories().some((c) => categoryType(c) === 'frozen');
    const locked = this.lock.status() !== 'off';
    return [
      { id: 'budget', name: 'Budget', summary: balance === null ? 'Not set' : formatUah(balance), unset: balance === null },
      { id: 'categories', name: 'Categories', summary: String(this.categories().length) },
      ...(hasFrozen
        ? [{ id: 'frozen' as const, name: 'Frozen money', summary: formatUah(this.budgetService.frozen()?.total ?? 0) }]
        : []),
      { id: 'security', name: 'Security', summary: locked ? 'On' : 'Off', unset: !locked },
      { id: 'data', name: 'Data', summary: this.dataSummary() },
    ];
  });

  private dataSummary(): string {
    const safe = this.storage.isProtected();
    return safe === undefined ? '' : safe ? 'Protected' : 'At risk';
  }

  protected open(section: Section['id']): void {
    void this.router.navigateByUrl(`/settings/${section}`);
  }
}
