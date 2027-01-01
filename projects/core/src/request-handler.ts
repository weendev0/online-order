import { Shop } from './catalog';
import { DeliveryPlan, NO_DELIVERY_PLAN, validateDeliveryPlan } from './delivery-plan';
import { CustomerDetails, ORDER_STATUSES, Order, OrderItem, OrderStatus, PlacedOrder } from './order';
import { validateCustomer } from './order-rules';
import { OrderAlerts, validateOrderAlerts } from './order-alerts';
import { isOrderingOpen } from './order-window';
import { OrderNotifier, OrderStore, SellerSessions, SettingsStore } from './ports';
import { priceItems } from './pricing';
import { validateDate } from './real-date';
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
  readonly lastOrderDate: string;
  readonly orderAlerts: OrderAlerts;
}

/** Every request the two apps can send: its input and its result. */
export interface RequestMap {
  getCatalog: { input: Record<string, never>; result: Shop };
  placeOrder: { input: PlaceOrderInput; result: PlacedOrder };
  logIn: { input: { password: string }; result: { token: string } };
  logOut: { input: { token: string }; result: null };
  getSellerData: { input: { token: string }; result: SellerData };
  updateOrder: { input: UpdateOrderInput & { token: string }; result: Order };
  planDelivery: {
    input: { token: string; numbers: readonly string[]; delivery: DeliveryPlan };
    result: readonly Order[];
  };
  resendReceipt: { input: { token: string; number: string }; result: null };
  setLastOrderDate: { input: { token: string; lastOrderDate: string }; result: { lastOrderDate: string } };
  setOrderAlerts: { input: { token: string; orderAlerts: OrderAlerts }; result: OrderAlerts };
}

export type Action = keyof RequestMap;
export type Input<A extends Action> = RequestMap[A]['input'];
export type Result<A extends Action> = RequestMap[A]['result'];

/** The use cases, independent of Google Sheets, HTTP and Angular. */
export class RequestHandler {
  private readonly useCases: { [A in Action]: (input: Input<A>) => Result<A> } = {
    getCatalog: () => ({ ...this.store.getCatalog(), lastOrderDate: this.settings.getLastOrderDate() }),
    placeOrder: (input) => this.placeOrder(input),
    logIn: ({ password }) => this.logIn(password),
    logOut: ({ token }) => {
      this.sessions.logOut(token);
      return null;
    },
    getSellerData: ({ token }) => {
      this.requireSeller(token);
      return {
        orders: [...this.store.getOrders()].reverse(),
        excelUrl: this.sessions.excelUrl,
        lastOrderDate: this.settings.getLastOrderDate(),
        orderAlerts: this.settings.getOrderAlerts(),
      };
    },
    updateOrder: (input) => this.updateOrder(input),
    planDelivery: (input) => this.planDelivery(input),
    resendReceipt: (input) => this.resendReceipt(input),
    setLastOrderDate: (input) => this.setLastOrderDate(input),
    setOrderAlerts: (input) => this.setOrderAlerts(input),
  };

  constructor(
    private readonly store: OrderStore,
    private readonly sessions: SellerSessions,
    private readonly notifier: OrderNotifier,
    private readonly settings: SettingsStore,
    private readonly now: () => Date,
  ) {}

  handle<A extends Action>(action: A, input: Input<A>): Result<A> {
    if (!Object.prototype.hasOwnProperty.call(this.useCases, action)) throw new UserError('Unknown request.');
    return this.useCases[action](input);
  }

  /** Emails after saving, so a slow or failed email never blocks or loses an order. */
  private placeOrder(input: PlaceOrderInput): PlacedOrder {
    const { order, isNew } = this.saveNewOrder(input);
    const paymentAccounts = this.settings.getPaymentAccounts();
    const isEmailSent = order.customer.email !== '' && this.notifier.sendSummary(order, paymentAccounts);
    if (isNew) this.alertSellers(order);
    return { ...order, isEmailSent, paymentAccounts };
  }

  private alertSellers(order: Order): void {
    const { isOn, emails } = this.settings.getOrderAlerts();
    if (isOn && emails.length > 0) this.notifier.alertSellers(order, emails);
  }

  /** Sending the same request again returns the order that is already saved. */
  private saveNewOrder(input: PlaceOrderInput): { order: Order; isNew: boolean } {
    if (!/^[\da-f-]{36}$/.test(String(input.requestId))) throw new UserError('Please refresh the app and try again.');
    const customer = validateCustomer(input.customer);

    return this.store.runExclusively(() => {
      const orders = this.store.getOrders();
      const savedOrder = orders.find((order) => order.requestId === input.requestId);
      if (savedOrder) return { order: savedOrder, isNew: false };
      if (!isOrderingOpen(this.settings.getLastOrderDate(), this.now())) {
        throw new UserError('Sorry, orders are now closed. Thank you so much for your support!');
      }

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
        delivery: NO_DELIVERY_PLAN,
      };
      this.store.add(order);
      return { order, isNew: true };
    });
  }

  private updateOrder(input: UpdateOrderInput & { token: string }): Order {
    this.requireSeller(input.token);
    if (!ORDER_STATUSES.includes(input.status)) throw new UserError('Please choose a valid status.');
    const customer = validateCustomer(input.customer);

    return this.store.runExclusively(() => {
      const order = this.findOrder(input.number);

      const updatedOrder: Order = {
        ...order,
        customer,
        pricing: priceItems(input.items, this.store.getCatalog(), order.pricing.lines),
        status: input.status,
        isPaid: input.isPaid === true,
      };
      this.store.update([updatedOrder]);
      return updatedOrder;
    });
  }

  /** Gives all the orders the same plan, and changes none of them when one does not exist. */
  private planDelivery(input: Input<'planDelivery'>): readonly Order[] {
    this.requireSeller(input.token);
    const { numbers } = input;
    if (!Array.isArray(numbers) || numbers.length === 0) throw new UserError('Please choose an order.');
    const delivery = validateDeliveryPlan(input.delivery);

    return this.store.runExclusively(() => {
      const orders = this.store.getOrders().filter((order) => numbers.includes(order.number));
      if (orders.length !== new Set(numbers).size) throw new UserError('An order does not exist. Please refresh.');

      const plannedOrders = orders.map((order) => ({ ...order, delivery }));
      this.store.update(plannedOrders);
      return plannedOrders;
    });
  }

  /** Uses the order as it is saved now, so the receipt includes the seller's changes. */
  private resendReceipt({ token, number }: { token: string; number: string }): null {
    this.requireSeller(token);
    const order = this.findOrder(number);
    if (order.customer.email === '') throw new UserError('This order has no email. Please add one first.');
    if (!this.notifier.sendSummary(order, this.settings.getPaymentAccounts()))
      throw new UserError('The receipt was not sent. Please try again later.');
    return null;
  }

  private setLastOrderDate(input: { token: string; lastOrderDate: string }): { lastOrderDate: string } {
    this.requireSeller(input.token);
    const lastOrderDate = validateDate(input.lastOrderDate);
    this.settings.setLastOrderDate(lastOrderDate);
    return { lastOrderDate };
  }

  private setOrderAlerts(input: { token: string; orderAlerts: OrderAlerts }): OrderAlerts {
    this.requireSeller(input.token);
    const alerts = validateOrderAlerts(input.orderAlerts);
    this.settings.setOrderAlerts(alerts);
    return alerts;
  }

  private logIn(password: string): { token: string } {
    const token = this.sessions.logIn(String(password ?? ''));
    if (!token) throw new UserError('The password is not correct.');
    return { token };
  }

  private findOrder(number: string): Order {
    const order = this.store.getOrders().find((candidate) => candidate.number === number);
    if (!order) throw new UserError('This order does not exist.');
    return order;
  }

  private requireSeller(token: string): void {
    if (!this.sessions.isValid(String(token ?? ''))) throw new LoginRequiredError();
  }
}

function nextOrderNumber(orders: readonly Order[]): string {
  const highest = Math.max(0, ...orders.map((order) => Number(order.number.split('-')[1]) || 0));
  return `CNY-${String(highest + 1).padStart(4, '0')}`;
}
