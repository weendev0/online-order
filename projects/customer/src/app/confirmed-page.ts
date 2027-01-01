import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Order } from '@core';
import { OrderDetails } from './order-details';
import { RedPacket } from './red-packet';

/** Thanks the customer and shows the order that was just sent. */
@Component({
  selector: 'app-confirmed-page',
  imports: [OrderDetails, RedPacket],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="screen">
      <header role="status">
        <h1>Thank you, we got your order</h1>
        <app-red-packet [orderNumber]="order().number" />
        <p>Please take a screenshot to keep a copy. Contact us to change your order.</p>
      </header>
      <app-order-details class="card" [pricing]="order().pricing" [customer]="order().customer" />
      <button type="button" class="button quiet" (click)="orderAgain.emit()">Make another order</button>
    </div>
  `,
})
export class ConfirmedPage {
  readonly order = input.required<Order>();
  readonly orderAgain = output();
}
