import {
  Catalog,
  CustomerDetails,
  FULFILMENT_METHODS,
  ORDER_STATUSES,
  Order,
  OrderStore,
  OrderSummary,
  Product,
  UserError,
  lineSubtotal,
  summariseOrders,
} from '../../projects/core/src';
import { Cell, isYes, readRows, replaceRows, text, toDay } from './sheet-helpers';

export const SHEETS = {
  orders: {
    name: 'Orders',
    headers: [
      'Order no.',
      'Date',
      'Customer',
      'Phone',
      'Method',
      'Address',
      'Notes',
      'Subtotal',
      'Discount',
      'Total',
      'Status',
      'Paid',
      'Request ID',
      'Items (do not edit)',
      // Added later, so they come last: older rows keep their columns.
      'Email',
      'Delivery date',
      'Remark',
    ],
  },
  items: {
    name: 'Order items',
    headers: ['Order no.', 'Customer', 'Item', 'Unit', 'Quantity', 'Unit price', 'Subtotal', 'Status'],
  },
  prepare: { name: 'To prepare', headers: ['Item', 'Unit', 'Still to prepare', 'Total ordered'] },
  catalog: {
    name: 'Items',
    headers: ['ID (do not edit)', 'Category', 'Name', 'Chinese name', 'Description', 'Unit', 'Price', 'Promo', 'Photo'],
  },
  promotion: { name: 'Promotion', headers: ['Packs', 'Price for the packs', 'Repeat'] },
  alerts: { name: 'Order alerts', headers: ['Email', 'Send'] },
  payment: { name: 'Payment', headers: ['Pay with', 'Number', 'Name'] },
} as const;

const LOCK_WAIT_MS = 20_000;

/**
 * One row in "Orders" holds the whole order, so saving an order is a single write.
 * "Order items" and "To prepare" are reports, rebuilt from "Orders" after every change.
 */
export class SheetOrderStore implements OrderStore {
  constructor(private readonly spreadsheet: GoogleAppsScript.Spreadsheet.Spreadsheet) {}

  getCatalog(): Catalog {
    const [promotionRow] = readRows(this.sheet('promotion'));
    return {
      products: readRows(this.sheet('catalog'))
        .map(toProduct)
        .filter((product) => product.id && product.price > 0),
      promotion: {
        bundleSize: Math.max(1, Math.trunc(Number(promotionRow?.[0]) || 1)),
        bundlePrice: promotionRow ? Number(promotionRow[1]) || Number.MAX_SAFE_INTEGER : Number.MAX_SAFE_INTEGER,
        isRepeatable: isYes(promotionRow?.[2]),
      },
    };
  }

  getOrders(): readonly Order[] {
    return readRows(this.sheet('orders'))
      .filter((row) => row[0] !== '')
      .map(toOrder);
  }

  add(order: Order): void {
    this.writeOrder(order, this.sheet('orders').getLastRow() + 1);
    this.refreshReports();
  }

  update(orders: readonly Order[]): void {
    const savedNumbers = readRows(this.sheet('orders')).map((row) => String(row[0]));
    for (const order of orders) {
      const index = savedNumbers.indexOf(order.number);
      if (index < 0) throw new UserError('This order does not exist.');
      this.writeOrder(order, index + 2);
    }
    this.refreshReports();
  }

  runExclusively<T>(work: () => T): T {
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(LOCK_WAIT_MS)) throw new UserError('Many orders are coming in. Please try again in a moment.');
    try {
      return work();
    } finally {
      SpreadsheetApp.flush();
      lock.releaseLock();
    }
  }

  private writeOrder(order: Order, rowNumber: number): void {
    const row = toRow(order);
    this.sheet('orders').getRange(rowNumber, 1, 1, row.length).setValues([row]);
  }

  /** The order is already saved here, so a report problem must not make the customer order again. */
  private refreshReports(): void {
    try {
      const orders = this.getOrders();
      replaceRows(this.sheet('items'), orders.flatMap(toItemRows));
      replaceRows(this.sheet('prepare'), toPrepareRows(summariseOrders(orders)));
    } catch (error) {
      console.error('Could not refresh the reports', error);
    }
  }

  private sheet(key: keyof typeof SHEETS): GoogleAppsScript.Spreadsheet.Sheet {
    const sheet = this.spreadsheet.getSheetByName(SHEETS[key].name);
    if (!sheet) throw new Error(`The sheet "${SHEETS[key].name}" is missing. Run setup() again.`);
    return sheet;
  }
}

function toRow(order: Order): Cell[] {
  const { customer, pricing } = order;
  return [
    text(order.number),
    new Date(order.createdAt),
    text(customer.name),
    text(customer.phone),
    customer.fulfilment,
    text(customer.address),
    text(customer.notes),
    pricing.subtotal,
    pricing.discount,
    pricing.total,
    order.status,
    order.isPaid ? 'Yes' : 'No',
    text(order.requestId),
    text(JSON.stringify(pricing.lines)),
    text(customer.email),
    text(order.delivery.date),
    text(order.delivery.remark),
  ];
}

function toOrder(row: Cell[]): Order {
  const [
    number,
    date,
    name,
    phone,
    method,
    address,
    notes,
    subtotal,
    discount,
    total,
    status,
    paid,
    requestId,
    lines,
    email,
    deliveryDate,
    remark,
  ] = row;
  const customer: CustomerDetails = {
    name: String(name),
    phone: String(phone),
    email: String(email ?? ''),
    fulfilment: FULFILMENT_METHODS.find((option) => option === method) ?? 'Pickup',
    address: String(address),
    notes: String(notes),
  };
  return {
    number: String(number),
    requestId: String(requestId),
    createdAt: new Date(date as Date).toISOString(),
    customer,
    pricing: {
      lines: JSON.parse(String(lines)),
      subtotal: Number(subtotal),
      discount: Number(discount),
      total: Number(total),
    },
    status: ORDER_STATUSES.find((option) => option === status) ?? 'New',
    isPaid: isYes(paid),
    delivery: { date: toDay(deliveryDate), remark: String(remark ?? '') },
  };
}

function toItemRows(order: Order): Cell[][] {
  return order.pricing.lines.map((line) => [
    text(order.number),
    text(order.customer.name),
    text(line.productName),
    text(line.unit),
    line.quantity,
    line.unitPrice,
    lineSubtotal(line),
    order.status,
  ]);
}

function toPrepareRows(summary: OrderSummary): Cell[][] {
  return summary.products.map((product) => [
    text(product.productName),
    text(product.unit),
    product.toPrepare,
    product.totalOrdered,
  ]);
}

export function toProductRow(product: Product): Cell[] {
  return [
    text(product.id),
    text(product.category),
    text(product.name),
    text(product.chineseName),
    text(product.description),
    text(product.unit),
    product.price,
    product.isPromoEligible ? 'Yes' : 'No',
    text(product.imageUrl),
  ];
}

function toProduct(row: Cell[]): Product {
  const [id, category, name, chineseName, description, unit, price, promo, imageUrl] = row;
  return {
    id: String(id),
    category: String(category),
    name: String(name),
    chineseName: String(chineseName),
    description: String(description),
    unit: String(unit),
    price: Number(price) || 0,
    isPromoEligible: isYes(promo),
    imageUrl: String(imageUrl),
  };
}
