import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Order } from '@core';
import { SellerStore } from './seller-store';

/** Emails the customer their receipt again and says what happened next to the button. */
@Component({
  selector: 'app-resend-receipt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="button quiet" [disabled]="store.isBusy()" (click)="send()">
      {{ isSending() ? 'Sending receipt…' : 'Resend receipt' }}
    </button>
    <p role="status">
      @if (sentTo()) {
        <span class="sent user-text">✓ Receipt sent to {{ sentTo() }}</span>
      } @else if (hasFailed()) {
        <span class="failed">{{ store.error() || 'The receipt was not sent.' }}</span>
      }
    </p>
  `,
  styles: `
    .button {
      width: 100%;
    }
    p {
      font-weight: 600;
    }
    p:not(:empty) {
      margin-top: 6px;
    }
    .sent {
      color: var(--color-good-ink);
    }
    .failed {
      color: var(--color-accent-text);
    }
  `,
})
export class ResendReceipt {
  readonly order = input.required<Order>();
  protected readonly store = inject(SellerStore);
  protected readonly isSending = signal(false);
  protected readonly hasFailed = signal(false);
  /** Kept as it was when sending, because the seller can change the order's email later. */
  protected readonly sentTo = signal('');

  protected async send(): Promise<void> {
    const order = this.order();
    this.sentTo.set('');
    this.hasFailed.set(false);
    this.isSending.set(true);
    const isSent = await this.store.resendReceipt(order);
    this.isSending.set(false);
    this.hasFailed.set(!isSent);
    if (isSent) this.sentTo.set(order.customer.email);
  }
}
