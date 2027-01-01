import {
  DEFAULT_CATALOG,
  NO_DELIVERY_PLAN,
  Order,
  OrderAlerts,
  OrderNotifier,
  OrderStore,
  RequestHandler,
  SellerSessions,
  SettingsStore,
  priceItems,
} from '@core';
import { readSavedValue, saveValue } from './saved-value';

const ORDERS_KEY = 'online-order-demo-orders-2';
const LAST_ORDER_DATE_KEY = 'online-order-demo-last-order-date';
const ORDER_ALERTS_KEY = 'online-order-demo-order-alerts';
const DEMO_PASSWORD = 'demo';
const DEMO_TOKEN = 'demo-token';

/** Runs the real order rules inside the browser, so the apps can be tried before Google Sheets is set up. */
class DemoOrderStore implements OrderStore {
  private orders = readSavedValue<Order[]>(ORDERS_KEY, createSampleOrders());

  getCatalog() {
    return DEFAULT_CATALOG;
  }

  getOrders(): readonly Order[] {
    return this.orders;
  }

  add(order: Order): void {
    this.save([...this.orders, order]);
  }

  update(changedOrders: readonly Order[]): void {
    this.save(this.orders.map((saved) => changedOrders.find(({ number }) => number === saved.number) ?? saved));
  }

  runExclusively<T>(work: () => T): T {
    return work();
  }

  private save(orders: Order[]): void {
    this.orders = orders;
    saveValue(ORDERS_KEY, orders);
  }
}

class DemoSellerSessions implements SellerSessions {
  readonly excelUrl = '';

  logIn(password: string): string | null {
    return password === DEMO_PASSWORD ? DEMO_TOKEN : null;
  }

  isValid(token: string): boolean {
    return token === DEMO_TOKEN;
  }

  logOut(): void {
    // Nothing to forget: the demo has one fixed token.
  }
}

class DemoOrderNotifier implements OrderNotifier {
  sendSummary(): boolean {
    return false; // The demo never sends anything.
  }

  alertSellers(): void {
    // The demo never sends anything.
  }
}

class DemoSettingsStore implements SettingsStore {
  getLastOrderDate(): string {
    return readSavedValue(LAST_ORDER_DATE_KEY, '');
  }

  setLastOrderDate(date: string): void {
    saveValue(LAST_ORDER_DATE_KEY, date);
  }

  getOrderAlerts(): OrderAlerts {
    return readSavedValue<OrderAlerts>(ORDER_ALERTS_KEY, { isOn: false, emails: [] });
  }

  setOrderAlerts(alerts: OrderAlerts): void {
    saveValue(ORDER_ALERTS_KEY, alerts);
  }

  getPaymentAccounts() {
    return [{ method: 'DuitNow (sample)', number: '012-000 0000', name: 'Sample name' }];
  }
}

function createSampleOrders(): Order[] {
  const sample = (index: number, name: string, items: Parameters<typeof priceItems>[0], isPaid: boolean): Order => ({
    number: `CNY-000${index}`,
    requestId: `sample-${index}`,
    createdAt: new Date(Date.now() - (4 - index) * 3_600_000).toISOString(),
    customer: {
      name: `${name} (sample)`,
      phone: `012-000 000${index}`,
      email: `sample${index}@example.com`,
      fulfilment: index === 2 ? 'Delivery' : 'Pickup',
      address: '',
      notes: '',
    },
    pricing: priceItems(items, DEFAULT_CATALOG),
    status: 'New',
    isPaid,
    delivery: NO_DELIVERY_PLAN,
  });

  return [
    sample(1, 'Mei Ling', [{ productId: 'set-a', quantity: 2 }], true),
    sample(
      2,
      'Jason',
      [
        { productId: 'premium-pork-500', quantity: 2 },
        { productId: 'mala-pork-450', quantity: 1 },
      ],
      false,
    ),
    sample(
      3,
      'Aunty Lan',
      [
        { productId: 'pineapple-tart-ball', quantity: 3 },
        { productId: 'almond-crisp', quantity: 1 },
      ],
      false,
    ),
  ];
}

export const demoHandler = new RequestHandler(
  new DemoOrderStore(),
  new DemoSellerSessions(),
  new DemoOrderNotifier(),
  new DemoSettingsStore(),
  () => new Date(),
);
