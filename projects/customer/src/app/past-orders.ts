import { Injectable, signal } from '@angular/core';
import { Order } from '@core';
import { readSavedValue, saveValue } from '@ui';

const STORAGE_KEY = 'online-order-past-orders';

/** Orders sent from this phone, newest first. */
@Injectable({ providedIn: 'root' })
export class PastOrders {
  readonly orders = signal<readonly Order[]>(readSavedValue<Order[]>(STORAGE_KEY, []));

  add(order: Order): void {
    this.orders.update((orders) => [order, ...orders.filter((saved) => saved.number !== order.number)]);
    saveValue(STORAGE_KEY, this.orders());
  }
}
