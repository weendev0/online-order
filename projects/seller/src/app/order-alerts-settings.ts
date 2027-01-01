import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MAX_ALERT_EMAILS, OrderAlerts } from '@core';
import { SellerStore } from './seller-store';

/** Lets the seller choose who gets an email for every new order. Each change is saved at once. */
@Component({
  selector: 'app-order-alerts-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (store.orderAlerts(); as alerts) {
      <h2>New order emails</h2>
      <label class="switch">
        <input
          #toggle
          type="checkbox"
          [checked]="alerts.isOn"
          [disabled]="store.isBusy()"
          (change)="setOn(alerts, toggle)"
        />
        Send an email for every new order
      </label>
      @if (alerts.isOn && alerts.emails.length === 0) {
        <p>Add an email below to start.</p>
      }
      <ul>
        @for (email of alerts.emails; track email) {
          <li>
            <span class="user-text">{{ email }}</span>
            <button
              type="button"
              [disabled]="store.isBusy()"
              [attr.aria-label]="'Remove ' + email"
              (click)="remove(alerts, email)"
            >
              Remove
            </button>
          </li>
        }
      </ul>
      @if (alerts.emails.length < maxEmails) {
        <form (submit)="$event.preventDefault(); add(alerts, newEmail)">
          <label class="field">
            Add an email
            <input #newEmail type="email" autocomplete="off" maxlength="254" placeholder="name@example.com" required />
          </label>
          <button type="submit" class="button" [disabled]="store.isBusy()">Add</button>
        </form>
      }
      @if (hasFailed() && store.error()) {
        <p class="error" role="alert">{{ store.error() }}</p>
      }
    }
  `,
  styles: `
    .switch {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      font-weight: 600;
      cursor: pointer;
    }
    .switch input {
      flex: none;
      width: 24px;
      height: 24px;
      accent-color: var(--color-accent);
    }
    li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      border-bottom: 1px solid var(--color-border);
    }
    li span {
      min-width: 0;
    }
    li button {
      flex: none;
      min-height: 44px;
      padding: 0;
      border: 0;
      background: none;
      color: var(--color-accent-text);
      text-decoration: underline;
    }
    form {
      display: grid;
      gap: 12px;
    }
  `,
})
export class OrderAlertsSettings {
  protected readonly store = inject(SellerStore);
  protected readonly maxEmails = MAX_ALERT_EMAILS;
  protected readonly hasFailed = signal(false);

  protected setOn(alerts: OrderAlerts, toggle: HTMLInputElement): void {
    const isOn = toggle.checked;
    toggle.checked = alerts.isOn; // Shows the new choice only once it is saved.
    void this.save({ ...alerts, isOn });
  }

  protected async add(alerts: OrderAlerts, field: HTMLInputElement): Promise<void> {
    if (await this.save({ ...alerts, emails: [...alerts.emails, field.value] })) field.value = '';
  }

  protected remove(alerts: OrderAlerts, email: string): void {
    void this.save({ ...alerts, emails: alerts.emails.filter((saved) => saved !== email) });
  }

  private async save(alerts: OrderAlerts): Promise<boolean> {
    const isSaved = await this.store.setOrderAlerts(alerts);
    this.hasFailed.set(!isSaved);
    return isSaved;
  }
}
