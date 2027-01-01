import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadServer } from './fake-google.mjs';

const customer = { name: 'Mei', phone: '0123456789', fulfilment: 'Delivery', address: '', notes: '' };
const order = (changes = {}) => ({
  requestId: randomUUID(),
  customer,
  items: [{ productId: 'set-b', quantity: 1 }],
  expectedTotal: 58,
  ...changes,
});

describe('order service', () => {
  let server;
  beforeEach(() => (server = loadServer()));
  const logIn = () => server.call('logIn', { password: server.password }).result.token;

  it('offers the 23 items from the sheet', () => {
    expect(server.call('getCatalog').result.products).toHaveLength(23);
  });

  it.each([
    [2, 106],
    [3, 149],
    [6, 298],
    [7, 351],
  ])('prices %i promo packs at RM%i', (quantity, expectedTotal) => {
    const items = [{ productId: 'premium-pork-500', quantity }];
    expect(server.call('placeOrder', order({ items, expectedTotal })).result.pricing.total).toBe(expectedTotal);
  });

  it('uses the price and promotion written in the sheet', () => {
    server.sheets.get('Promotion').rows[1][2] = 'No';
    const items = [{ productId: 'premium-pork-500', quantity: 6 }];
    expect(server.call('placeOrder', order({ items, expectedTotal: 308 })).result.number).toBe('CNY-0001');
  });

  it('saves the same order only once and numbers new ones in sequence', () => {
    const first = order();
    expect(server.call('placeOrder', first).result.number).toBe('CNY-0001');
    expect(server.call('placeOrder', first).result.number).toBe('CNY-0001');
    expect(server.call('placeOrder', order()).result.number).toBe('CNY-0002');
  });

  it('keeps the first 0 of a phone number and never runs customer text as a formula', () => {
    server.call('placeOrder', order({ customer: { ...customer, notes: '=1+1' } }));
    const row = server.sheets.get('Orders').rows[1];
    expect(row[3]).toBe('0123456789');
    expect(row[6]).toBe('=1+1');
  });

  it.each([
    ['a wrong total', { expectedTotal: 1 }],
    ['no items', { items: [] }],
    ['a negative quantity', { items: [{ productId: 'set-b', quantity: -1 }] }],
    ['an unknown item', { items: [{ productId: 'nothing', quantity: 1 }] }],
    ['a bad phone number', { customer: { ...customer, phone: 'abc' } }],
  ])('refuses %s', (_, changes) => {
    expect(server.call('placeOrder', order(changes)).error).toBeTruthy();
    expect(server.sheets.get('Orders').rows).toHaveLength(1);
  });

  it('finds orders by phone number, newest first, without personal details', () => {
    server.call('placeOrder', order({ customer: { ...customer, address: 'Jalan 1', notes: 'Ring the bell' } }));
    server.call('placeOrder', order({ customer: { ...customer, phone: '0199999999' } }));
    server.call('placeOrder', order({ customer: { ...customer, phone: '+60 12-345 6789' } }));

    const found = server.call('findOrders', { phone: '012-345 6789' }).result;
    expect(found.map((receipt) => receipt.number)).toEqual(['CNY-0003', 'CNY-0001']);
    expect(Object.keys(found[0]).sort()).toEqual(['createdAt', 'isPaid', 'number', 'pricing', 'status']);
    expect(server.call('findOrders', { phone: '0111111111' }).result).toEqual([]);
  });

  it.each(['', '123', '=1+1', undefined])('refuses to find orders for the phone number %s', (phone) => {
    expect(server.call('findOrders', { phone }).error).toBeTruthy();
  });

  it('limits how often phone numbers can be tried', () => {
    for (let i = 0; i < 60; i++) server.call('findOrders', { phone: '0111111111' });
    expect(server.call('findOrders', { phone: '0123456789' }).error).toContain('Too many');
  });

  it('shows orders only to the logged-in seller', () => {
    expect(server.call('getSellerData', { token: '' }).loginRequired).toBe(true);
    expect(server.call('logIn', { password: 'wrong' }).error).toBeTruthy();
    const token = logIn();
    expect(server.call('getSellerData', { token }).result.orders).toEqual([]);
    server.call('logOut', { token });
    expect(server.call('getSellerData', { token }).loginRequired).toBe(true);
  });

  it('lets the seller edit an order and refreshes the reports', () => {
    server.call('placeOrder', order());
    server.call('placeOrder', order());
    const token = logIn();
    const edit = { token, customer, isPaid: true };
    const items = [
      { productId: 'set-b', quantity: 2 },
      { productId: 'set-a', quantity: 1 },
    ];
    const edited = server.call('updateOrder', { ...edit, number: 'CNY-0001', items, status: 'Ready' }).result;
    server.call('updateOrder', { ...edit, number: 'CNY-0002', items: order().items, status: 'Cancelled' });

    expect(edited.pricing.total).toBe(258);
    expect(server.sheets.get('Order items').rows.filter((row) => row?.[0]).length).toBe(4);
    expect(server.sheets.get('To prepare').rows[1]).toEqual(['Set A', 'set', 0, 1]);
  });

  it('keeps the agreed price when the seller edits after a price change', () => {
    server.call('placeOrder', order());
    server.sheets.get('Items').rows.find((row) => row[0] === 'set-b')[6] = 99;
    const change = {
      token: logIn(),
      number: 'CNY-0001',
      customer,
      items: [{ productId: 'set-b', quantity: 2 }],
      status: 'New',
      isPaid: false,
    };
    expect(server.call('updateOrder', change).result.pricing.total).toBe(116);
  });

  it('keeps orders and the password when setup runs again', () => {
    server.call('placeOrder', order());
    const { password } = server;
    server.setup();
    expect(server.call('logIn', { password }).result.token).toBeTruthy();
    expect(server.sheets.get('Orders').rows).toHaveLength(2);
  });

  it('stops password guessing', () => {
    for (let i = 0; i < 20; i++) server.call('logIn', { password: 'guess' });
    expect(server.call('logIn', { password: server.password }).error).toContain('Too many');
  });
});
