import { describe, expect, it } from 'vitest';
import { NO_DELIVERY_PLAN, Order, matchesSearch } from '../src';

const order: Order = {
  number: 'CNY-0007',
  requestId: 'request',
  createdAt: '2027-01-01T00:00:00.000Z',
  customer: {
    name: 'Mei Ling',
    phone: '+60 12-345 6789',
    email: 'mei@example.com',
    fulfilment: 'Pickup',
    address: '',
    notes: '',
  },
  pricing: { lines: [], subtotal: 0, discount: 0, total: 0 },
  status: 'New',
  isPaid: false,
  delivery: NO_DELIVERY_PLAN,
};

describe('matchesSearch', () => {
  it.each(['MEI@example', ' mei ling ', 'cny-0007', '0123456789', '012-345', '60123456789', '6789'])(
    'finds the order with "%s"',
    (text) => expect(matchesSearch(order, text)).toBe(true),
  );

  it.each(['someone@else.com', '0199999999', '-', '+'])('does not find the order with "%s"', (text) =>
    expect(
      matchesSearch({ ...order, number: 'CNY0007', customer: { ...order.customer, phone: '0123456789' } }, text),
    ).toBe(false),
  );

  it('works for an older order without an email', () => {
    expect(matchesSearch({ ...order, customer: { ...order.customer, email: '' } }, '0123456789')).toBe(true);
  });
});
