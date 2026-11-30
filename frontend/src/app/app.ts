import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppLock } from './core/security/app-lock';
import { LockScreen } from './features/lock/lock-screen';

@Component({
  imports: [RouterOutlet, LockScreen],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly lock = inject(AppLock);
}
