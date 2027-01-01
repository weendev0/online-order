import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { AllOrdersSummary } from './all-orders-summary';
import { OrderDetails } from './order-details';
import { FoundOrders, OrderLookup } from './order-lookup';
import { PastOrders } from './past-orders';
import { RedPacket } from './red-packet';

@Component({
  selector: 'app-past-orders-page',
  imports: [AllOrdersSummary, DatePipe, OrderDetails, OrderLookup, RedPacket],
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
      @if (!justConfirmed()) {
        <app-order-lookup class="card" (found)="foundOrders.set($event)" />
      }

      @if (foundOrders(); as found) {
        <div class="results" role="status">
          <h2>Orders for {{ found.phone }}</h2>
          @if (found.orders.length === 0) {
            <p>No orders found. Check the number, or contact us.</p>
          }
        </div>
        @if (found.orders.length > 1) {
          <app-all-orders-summary class="card" [orders]="found.orders" />
        }
        @for (order of found.orders; track order.number) {
          <section class="card">
            <h2>
              {{ order.number }} <span class="pill">{{ order.status }}</span>
            </h2>
            <p class="muted">
              Sent {{ order.createdAt | date: 'd MMM yyyy, h:mm a' }} · {{ order.isPaid ? 'Paid' : 'Not paid yet' }}
            </p>
            <app-order-details [pricing]="order.pricing" />
          </section>
        }
        <button type="button" class="button quiet" (click)="foundOrders.set(null)">
          Show orders sent from this phone
        </button>
      } @else {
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
      }
    </div>
  `,
  styles: `
    .results {
      display: grid;
      gap: 8px;
    }
  `,
})
export class PastOrdersPage {
  readonly justConfirmed = input('');
  protected readonly pastOrders = inject(PastOrders);
  protected readonly foundOrders = signal<FoundOrders | null>(null);
}
