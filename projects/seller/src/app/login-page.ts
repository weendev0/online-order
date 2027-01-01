import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IS_DEMO } from '@ui';
import { SellerStore } from './seller-store';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="screen" (submit)="logIn($event, password.value)">
      <h1>Seller orders</h1>
      <label class="field">
        Password
        <input #password type="password" autocomplete="current-password" required />
        @if (isDemo) {
          <small>The demo password is “demo”.</small>
        }
      </label>
      @if (store.error(); as message) {
        <p class="error" role="alert">{{ message }}</p>
      }
      <button type="submit" class="button" [disabled]="store.isBusy()">
        {{ store.isBusy() ? 'Logging in…' : 'Log in' }}
      </button>
    </form>
  `,
})
export class LoginPage {
  protected readonly store = inject(SellerStore);
  protected readonly isDemo = IS_DEMO;

  protected logIn(event: Event, password: string): void {
    event.preventDefault();
    void this.store.logIn(password);
  }
}
