import { Catalog } from './catalog';
import { CustomerDetails, ORDER_STATUSES, Order, OrderItem, OrderStatus, PlacedOrder } from './order';
import { validateCustomer } from './order-rules';
import { OrderNotifier, OrderStore, SellerSessions } from './ports';
import { priceItems } from './pricing';
import { LoginRequiredError, UserError } from './user-error';

export interface PlaceOrderInput {
  requestId: string;
  customer: CustomerDetails;
  items: readonly OrderItem[];
  /** The total the customer saw before confirming. */
  expectedTotal: number;
}

export interface UpdateOrderInput {
  number: string;
  customer: CustomerDetails;
  items: readonly OrderItem[];
  status: OrderStatus;
  isPaid: boolean;
}

export interface SellerData {
  readonly orders: readonly Order[];
  readonly excelUrl: string;
}

/** Every request the two apps can send: its input and its result. */
export interface RequestMap {
  getCatalog: { input: Record<string, never>; result: Catalog };
  placeOrder: { input: PlaceOrderInput; result: PlacedOrder };
  logIn: { input: { password: string }; result: { token: string } };
  logOut: { input: { token: string }; result: null };
  getSellerData: { input: { token: string }; result: SellerData };
  updateOrder: { input: UpdateOrderInput & { token: string }; result: Order };
}

export type Action = keyof RequestMap;
export type Input<A extends Action> = RequestMap[A]['input'];
export type Result<A extends Action> = RequestMap[A]['result'];

/** The use cases, independent of Google Sheets, HTTP and Angular. */
export class RequestHandler {
  private readonly useCases: { [A in Action]: (input: Input<A>) => Result<A> } = {
    getCatalog: () => this.store.getCatalog(),
    placeOrder: (input) => this.placeOrder(input),
    logIn: ({ password }) => this.logIn(password),
    logOut: ({ token }) => {
      this.sessions.logOut(token);
      return null;
    },
    getSellerData: ({ token }) => {
      this.requireSeller(token);
      return { orders: [...this.store.getOrders()].reverse(), excelUrl: this.sessions.excelUrl };
    },
    updateOrder: (input) => this.updateOrder(input),
  };

  constructor(
    private readonly store: OrderStore,
    private readonly sessions: SellerSessions,
    private readonly notifier: OrderNotifier,
    private readonly now: () => Date,
  ) {}

  handle<A extends Action>(action: A, input: Input<A>): Result<A> {
    if (!Object.prototype.hasOwnProperty.call(this.useCases, action)) throw new UserError('Unknown request.');
    return this.useCases[action](input);
  }

  /** Emails after saving, so a slow or failed email never blocks or loses an order. */
  private placeOrder(input: PlaceOrderInput): PlacedOrder {
    const order = this.saveNewOrder(input);
    return { ...order, isEmailSent: order.customer.email !== '' && this.notifier.sendSummary(order) };
  }

  private saveNewOrder(input: PlaceOrderInput): Order {
    if (!/^[\da-f-]{36}$/.test(String(input.requestId))) throw new UserError('Please refresh the app and try again.');
    const customer = validateCustomer(input.customer);

    return this.store.runExclusively(() => {
      const orders = this.store.getOrders();
      const savedOrder = orders.find((order) => order.requestId === input.requestId);
      if (savedOrder) return savedOrder;

      const pricing = priceItems(input.items, this.store.getCatalog());
      if (pricing.total !== input.expectedTotal) {
        throw new UserError('A price has changed. Please close and reopen the app to see the new total.');
      }

      const order: Order = {
        number: nextOrderNumber(orders),
        requestId: input.requestId,
        createdAt: this.now().toISOString(),
        customer,
        pricing,
        status: 'New',
        isPaid: false,
      };
      this.store.add(order);
      return order;
    });
  }

  private updateOrder(input: UpdateOrderInput & { token: string }): Order {
    this.requireSeller(input.token);
    if (!ORDER_STATUSES.includes(input.status)) throw new UserError('Please choose a valid status.');
    const customer = validateCustomer(input.customer);

    return this.store.runExclusively(() => {
      const order = this.store.getOrders().find((candidate) => candidate.number === input.number);
      if (!order) throw new UserError('This order does not exist.');

      const updatedOrder: Order = {
        ...order,
        customer,
        pricing: priceItems(input.items, this.store.getCatalog(), order.pricing.lines),
        status: input.status,
        isPaid: input.isPaid === true,
      };
      this.store.update(updatedOrder);
      return updatedOrder;
    });
  }

  private logIn(password: string): { token: string } {
    const token = this.sessions.logIn(String(password ?? ''));
    if (!token) throw new UserError('The password is not correct.');
    return { token };
  }

  private requireSeller(token: string): void {
    if (!this.sessions.isValid(String(token ?? ''))) throw new LoginRequiredError();
  }
}

function nextOrderNumber(orders: readonly Order[]): string {
  const highest = Math.max(0, ...orders.map((order) => Number(order.number.split('-')[1]) || 0));
  return `CNY-${String(highest + 1).padStart(4, '0')}`;
}
