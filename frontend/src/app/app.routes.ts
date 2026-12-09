import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Finance',
    loadComponent: () => import('./features/home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'add',
    title: 'Add expense',
    loadComponent: () => import('./features/expense-entry/expense-entry.page').then((m) => m.ExpenseEntryPage),
  },
  {
    path: 'settings',
    children: [
      {
        path: '',
        title: 'Settings',
        loadComponent: () => import('./features/settings/settings.page').then((m) => m.SettingsPage),
      },
      {
        path: 'budget',
        title: 'Budget',
        loadComponent: () => import('./features/settings/budget/budget-settings.page').then((m) => m.BudgetSettingsPage),
      },
      {
        path: 'categories',
        title: 'Categories',
        loadComponent: () =>
          import('./features/settings/categories/categories-settings.page').then((m) => m.CategoriesSettingsPage),
      },
      {
        path: 'frozen',
        title: 'Frozen money',
        loadComponent: () => import('./features/settings/frozen/frozen-settings.page').then((m) => m.FrozenSettingsPage),
      },
      {
        path: 'security',
        title: 'Security',
        loadComponent: () => import('./features/settings/security/security-settings.page').then((m) => m.SecuritySettingsPage),
      },
      {
        path: 'data',
        title: 'Data',
        loadComponent: () => import('./features/settings/data/data-settings.page').then((m) => m.DataSettingsPage),
      },
    ],
  },
  {
    path: 'stats',
    title: 'Statistics',
    loadComponent: () => import('./features/stats/stats.page').then((m) => m.StatsPage),
  },
  { path: '**', redirectTo: '' },
];
