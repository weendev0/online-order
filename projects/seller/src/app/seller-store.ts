import { Injectable, computed, inject, signal } from '@angular/core';
import {
  Action,
  DeliveryPlan,
  Input,
  LoginRequiredError,
  NO_DELIVERY_PLAN,
  Order,
  OrderAlerts,
  Product,
  Result,
  UpdateOrderInput,
  findSetContents,
  summariseOrders,
} from '@core';
import { Backend, readSavedValue, saveValue, toMessage } from '@ui';

const TOKEN_KEY = 'online-order-seller-token';

/** The seller's login, orders and totals. */
@Injectable({ providedIn: 'root' })
export class SellerStore {
  private readonly backend = inject(Backend);
  private readonly token = signal(readSavedValue(TOKEN_KEY, ''));

  readonly isLoggedIn = computed(() => this.token() !== '');
  readonly orders = signal<readonly Order[] | null>(null);
  readonly products = signal<readonly Product[]>([]);
  readonly excelUrl = signal('');
  readonly lastOrderDate = signal('');
  /** Null until loaded, or when the server is older than this app. */
  readonly orderAlerts = signal<OrderAlerts | null>(null);
  readonly error = signal('');
  readonly isBusy = signal(false);
  /** Number of the order whose payment is being saved now. Empty when there is none. */
  readonly savingPaymentOf = signal('');
  readonly summary = computed(() => summariseOrders(this.orders() ?? []));

  readonly setContents = computed(() => findSetContents(this.products()));

  /** Returns false when the password is wrong or the service cannot be reached. */
  async logIn(password: string): Promise<boolean> {
    return this.run(async () => {
      const { token } = await this.backend.send('logIn', { password });
      this.saveToken(token);
      await this.fetchOrders();
    });
  }

  async logOut(): Promise<void> {
    const token = this.token();
    this.forgetSeller();
    await this.run(() => this.backend.send('logOut', { token }));
  }

  async load(): Promise<void> {
    if (!this.isLoggedIn() || this.isBusy()) return;
    await this.run(() => this.fetchOrders());
  }

  async loadProducts(): Promise<void> {
    await this.run(() => this.fetchProducts());
  }

  async update(order: Order, change: Partial<Omit<UpdateOrderInput, 'number'>>): Promise<boolean> {
    return this.run(async () => {
      const updatedOrder = await this.sendAsSeller('updateOrder', {
        token: this.token(),
        number: order.number,
        customer: order.customer,
        items: order.pricing.lines.map(({ productId, quantity }) => ({ productId, quantity })),
        status: order.status,
        isPaid: order.isPaid,
        ...change,
      });
      this.replaceOrders([updatedOrder]);
    });
  }

  async planDelivery(orders: readonly Order[], delivery: DeliveryPlan): Promise<boolean> {
    return this.run(async () => {
      const numbers = orders.map(({ number }) => number);
      this.replaceOrders(await this.sendAsSeller('planDelivery', { token: this.token(), numbers, delivery }));
    });
  }

  async setPaid(order: Order, isPaid: boolean): Promise<void> {
    this.savingPaymentOf.set(order.number);
    await this.update(order, { isPaid });
    this.savingPaymentOf.set('');
  }

  async resendReceipt({ number }: Order): Promise<boolean> {
    return this.run(() => this.sendAsSeller('resendReceipt', { token: this.token(), number }));
  }

  /** An empty date keeps orders open. */
  async setLastOrderDate(date: string): Promise<boolean> {
    return this.run(async () => {
      const saved = await this.sendAsSeller('setLastOrderDate', { token: this.token(), lastOrderDate: date });
      this.lastOrderDate.set(saved.lastOrderDate);
    });
  }

  async setOrderAlerts(orderAlerts: OrderAlerts): Promise<boolean> {
    return this.run(async () =>
      this.orderAlerts.set(await this.sendAsSeller('setOrderAlerts', { token: this.token(), orderAlerts })),
    );
  }

  private replaceOrders(changedOrders: readonly Order[]): void {
    const changes = new Map(changedOrders.map((order) => [order.number, order]));
    this.orders.update((orders) => orders?.map((order) => changes.get(order.number) ?? order) ?? null);
  }

  private async fetchProducts(): Promise<void> {
    this.products.set((await this.backend.send('getCatalog', {})).products);
  }

  private async fetchOrders(): Promise<void> {
    // Products only add what is inside each set, so the orders never wait for them or fail with them.
    this.fetchProducts().catch((error: unknown) => console.error('Could not load the products', error));
    const { orders, excelUrl, lastOrderDate, orderAlerts } = await this.sendAsSeller('getSellerData', {
      token: this.token(),
    });
    // An older server sends no plans.
    this.orders.set(orders.map((order) => ({ ...order, delivery: order.delivery ?? NO_DELIVERY_PLAN })));
    this.excelUrl.set(excelUrl);
    this.orderAlerts.set(orderAlerts ?? null);
    this.lastOrderDate.set(lastOrderDate);
  }

  private async sendAsSeller<A extends Action>(action: A, input: Input<A>): Promise<Result<A>> {
    try {
      return await this.backend.send(action, input);
    } catch (error) {
      if (error instanceof LoginRequiredError) this.forgetSeller();
      throw error;
    }
  }

  private async run(work: () => Promise<unknown>): Promise<boolean> {
    this.error.set('');
    this.isBusy.set(true);
    try {
      await work();
      return true;
    } catch (error) {
      this.error.set(toMessage(error));
      return false;
    } finally {
      this.isBusy.set(false);
    }
  }

  private forgetSeller(): void {
    this.saveToken('');
    this.orders.set(null);
  }

  private saveToken(token: string): void {
    this.token.set(token);
    saveValue(TOKEN_KEY, token);
  }
}
