import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { AllOrdersSummary } from './all-orders-summary';
import { OrderDetails } from './order-details';
import { PastOrders } from './past-orders';
import { RedPacket } from './red-packet';

@Component({
  selector: 'app-past-orders-page',
  imports: [AllOrdersSummary, DatePipe, OrderDetails, RedPacket],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="screen">
      <header>
        @if (justConfirmed(); as number) {
          <div role="status">
            <h1>Thank you, we got your order</h1>
            <app-red-packet [orderNumber]="number" />
          </div>
        } @else {
          <h1>Past orders</h1>
        }
      </header>
      @if (pastOrders.orders().length > 1) {
        <app-all-orders-summary class="card" [orders]="pastOrders.orders()" />
      }
      @for (order of pastOrders.orders(); track order.number) {
        <section class="card">
          <h2>{{ order.number }}</h2>
          <p class="muted">Sent {{ order.createdAt | date: 'd MMM yyyy, h:mm a' }}</p>
          <app-order-details [pricing]="order.pricing" [customer]="order.customer" />
        </section>
      } @empty {
        <p>Orders you send from this phone appear here.</p>
      }
      @if (pastOrders.orders().length > 0) {
        <p class="muted">These are the orders as you sent them. Contact us to change one.</p>
      }
    </div>
  `,
})
export class PastOrdersPage {
  readonly justConfirmed = input('');
  protected readonly pastOrders = inject(PastOrders);
}
