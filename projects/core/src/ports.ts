import { Catalog } from './catalog';
import { Order } from './order';
import { OrderAlerts } from './order-alerts';
import { PaymentAccount } from './payment-account';

/** What the order rules need from the outside. Google Sheets and the demo each provide their own. */
export interface OrderStore {
  getCatalog(): Catalog;
  getOrders(): readonly Order[];
  add(order: Order): void;
  update(orders: readonly Order[]): void;
  /** Runs one change at a time, so two customers can never get the same order number. */
  runExclusively<T>(work: () => T): T;
}

export interface OrderNotifier {
  /** Sends the customer a summary. Returns false when it could not be sent; the order itself is already saved. */
  sendSummary(order: Order, paymentAccounts: readonly PaymentAccount[]): boolean;
  /** Tells the sellers about a new order. A problem here must never reach the customer. */
  alertSellers(order: Order, emails: readonly string[]): void;
}

export interface SettingsStore {
  /** Such as 2027-02-05. Empty when there is no last date. */
  getLastOrderDate(): string;
  setLastOrderDate(date: string): void;
  getOrderAlerts(): OrderAlerts;
  setOrderAlerts(alerts: OrderAlerts): void;
  getPaymentAccounts(): readonly PaymentAccount[];
}

export interface SellerSessions {
  /** Returns a new token, or null when the password is wrong. */
  logIn(password: string): string | null;
  isValid(token: string): boolean;
  logOut(token: string): void;
  /** Address that downloads the orders as an Excel file. Empty when not available. */
  readonly excelUrl: string;
}
