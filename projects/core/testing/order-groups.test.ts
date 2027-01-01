import { expect, it } from 'vitest';
import { NO_DELIVERY_PLAN, Order, groupByEmail } from '../src';

const order = (number: string, email: string): Order => ({
  number,
  requestId: number,
  createdAt: '2027-01-01T00:00:00.000Z',
  customer: { name: 'Mei Ling', phone: '0123456789', email, fulfilment: 'Pickup', address: '', notes: '' },
  pricing: { lines: [], subtotal: 0, discount: 0, total: 0 },
  status: 'New',
  isPaid: false,
  delivery: NO_DELIVERY_PLAN,
});

it('groups orders by email, ignoring capitals, with the orders without an email last', () => {
  const groups = groupByEmail([
    order('5', ''),
    order('4', 'mei@example.com'),
    order('3', 'jason@example.com'),
    order('2', 'Mei@Example.com'),
    order('1', ''),
  ]);

  expect(groups.map(({ email, orders }) => [email, orders.map(({ number }) => number)])).toEqual([
    ['mei@example.com', ['4', '2']],
    ['jason@example.com', ['3']],
    ['', ['5', '1']],
  ]);
});

it('has no groups when there are no orders', () => expect(groupByEmail([])).toEqual([]));
