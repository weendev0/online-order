import { Order } from './order';

export interface EmailGroup {
  /** In lower case. Empty for the orders without an email. */
  readonly email: string;
  readonly orders: readonly Order[];
}

/** Puts orders with the same email together and keeps their sequence. Orders without an email come last. */
export function groupByEmail(orders: readonly Order[]): EmailGroup[] {
  const groups = new Map<string, Order[]>();
  for (const order of orders) {
    const email = order.customer.email.trim().toLowerCase();
    groups.set(email, [...(groups.get(email) ?? []), order]);
  }
  return [...groups]
    .map(([email, groupedOrders]) => ({ email, orders: groupedOrders }))
    .sort((a, b) => Number(a.email === '') - Number(b.email === ''));
}
