import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { PaymentAccount } from '@core';
import { RinggitPipe } from '@ui';

/** Tells the customer how much to pay and where to. */
@Component({
  selector: 'app-payment-info',
  imports: [RinggitPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>How to pay</h2>
    <p>
      Please pay <strong class="number">{{ amount() | ringgit }}</strong> to:
    </p>
    <ul>
      @for (account of accounts(); track $index) {
        <li>
          <span>{{ account.method }}</span>
          <strong class="account-number">{{ account.number }}</strong>
          <span class="user-text">{{ account.name }}</span>
          <button type="button" class="button quiet" (click)="copy(account.number)">
            {{ copiedNumber() === account.number ? '✓ Number copied' : 'Copy number' }}
          </button>
        </li>
      }
    </ul>
    <p>
      Use <strong>{{ reference() }}</strong> as the payment reference.
    </p>
  `,
  styles: `
    :host {
      display: grid;
      gap: 12px;
    }
    ul {
      display: grid;
      gap: 12px;
    }
    li {
      display: grid;
      padding: 16px;
      border-radius: 16px;
      background: var(--color-gold-dim);
    }
    .account-number {
      font-size: 24px;
      user-select: all;
    }
    button {
      margin-top: 10px;
    }
  `,
})
export class PaymentInfo {
  readonly amount = input.required<number>();
  readonly accounts = input.required<readonly PaymentAccount[]>();
  readonly reference = input.required<string>();
  protected readonly copiedNumber = signal('');

  protected async copy(number: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(number);
      this.copiedNumber.set(number);
    } catch {
      // Some browsers block copying. The number can still be selected by hand.
    }
  }
}
