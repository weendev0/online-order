import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PlacedOrder } from '@core';
import { OrderDetails } from './order-details';
import { PaymentInfo } from './payment-info';
import { RedPacket } from './red-packet';

/** Thanks the customer and shows the order that was just sent. */
@Component({
  selector: 'app-confirmed-page',
  imports: [OrderDetails, PaymentInfo, RedPacket],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="screen">
      <header role="status">
        <h1>Thank you, we got your order</h1>
        <app-red-packet [orderNumber]="order().number" />
        @if (order().isEmailSent) {
          <p>
            Please check your email. We sent your order summary to
            <strong class="user-text">{{ order().customer.email }}</strong>. If you cannot find it, look in your spam
            folder.
          </p>
        } @else {
          <p>We could not email your summary. Your order is saved, so please take a screenshot to keep a copy.</p>
        }
        <p>Contact us to change your order.</p>
      </header>
      @if (paymentAccounts().length > 0) {
        <app-payment-info
          class="card"
          [amount]="order().pricing.total"
          [accounts]="paymentAccounts()"
          [reference]="order().number"
        />
      }
      <app-order-details class="card" [pricing]="order().pricing" [customer]="order().customer" />
      <button type="button" class="button quiet" (click)="orderAgain.emit()">Make another order</button>
    </div>
  `,
  styles: `
    header {
      display: grid;
      gap: 10px;
    }
  `,
})
export class ConfirmedPage {
  readonly order = input.required<PlacedOrder>();
  readonly orderAgain = output();
  /** A server older than this app sends no accounts. */
  protected readonly paymentAccounts = computed(() => this.order().paymentAccounts ?? []);
}
