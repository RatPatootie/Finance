import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-settings-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings-header.html',
  styleUrl: './settings-header.scss',
})
export class SettingsHeader {
  private readonly router = inject(Router);
  readonly title = input.required<string>();
  readonly backTo = input('/settings');

  protected back(): void {
    void this.router.navigateByUrl(this.backTo());
  }
}
