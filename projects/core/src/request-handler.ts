import { Catalog } from './catalog';
import { CustomerDetails, ORDER_STATUSES, Order, OrderItem, OrderReceipt, OrderStatus } from './order';
import { isSamePhone, isValidPhone, validateCustomer } from './order-rules';
import { OrderStore, SellerSessions } from './ports';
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
  placeOrder: { input: PlaceOrderInput; result: Order };
  findOrders: { input: { phone: string }; result: readonly OrderReceipt[] };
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
    findOrders: ({ phone }) => this.findOrders(phone),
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
    private readonly now: () => Date,
  ) {}

  handle<A extends Action>(action: A, input: Input<A>): Result<A> {
    if (!Object.prototype.hasOwnProperty.call(this.useCases, action)) throw new UserError('Unknown request.');
    return this.useCases[action](input);
  }

  private placeOrder(input: PlaceOrderInput): Order {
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

  private findOrders(typedPhone: string): OrderReceipt[] {
    const phone = String(typedPhone ?? '').trim();
    if (!isValidPhone(phone)) throw new UserError('Please enter a valid phone number.');

    return this.store
      .getOrders()
      .filter((order) => isSamePhone(order.customer.phone, phone))
      .map(toReceipt)
      .reverse();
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

/** Names each field, so a field added to Order later is never shown by accident. */
function toReceipt({ number, createdAt, pricing, status, isPaid }: Order): OrderReceipt {
  return { number, createdAt, pricing, status, isPaid };
}

function nextOrderNumber(orders: readonly Order[]): string {
  const highest = Math.max(0, ...orders.map((order) => Number(order.number.split('-')[1]) || 0));
  return `CNY-${String(highest + 1).padStart(4, '0')}`;
}
