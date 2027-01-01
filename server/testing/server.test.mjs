import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadServer } from './fake-google.mjs';

const customer = {
  name: 'Mei',
  phone: '0123456789',
  email: 'mei@example.com',
  fulfilment: 'Delivery',
  address: '',
  notes: '',
};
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
    ['two emails', { customer: { ...customer, email: 'a@example.com,b@example.com' } }],
    ['a bad phone number', { customer: { ...customer, phone: 'abc' } }],
  ])('refuses %s', (_, changes) => {
    expect(server.call('placeOrder', order(changes)).error).toBeTruthy();
    expect(server.sheets.get('Orders').rows).toHaveLength(1);
  });

  it('emails the summary to the customer', () => {
    const items = [{ productId: 'premium-pork-500', quantity: 3 }];
    const placed = server.call('placeOrder', order({ items, expectedTotal: 149 })).result;

    expect(placed.isEmailSent).toBe(true);
    expect(server.emails).toHaveLength(1);
    expect(server.emails[0]).toMatchObject({ to: 'mei@example.com', subject: '新年快乐! Your order receipt CNY-0001' });
    expect(server.emails[0].body).toContain('3 x RM53.00 = RM159.00');
    expect(server.emails[0].body).toContain('Promo discount: -RM10.00');
    expect(server.emails[0].body).toContain('Total: RM149.00');
    for (const text of ['新年快乐', 'CNY-0001', 'RM159.00', '-RM10.00', 'RM149.00', 'Not paid yet']) {
      expect(server.emails[0].htmlBody).toContain(text);
    }
  });

  it('lists what is inside a set in the receipt', () => {
    const items = [
      { productId: 'set-b', quantity: 2 },
      { productId: 'premium-pork-500', quantity: 1 },
    ];
    server.call('placeOrder', order({ items, expectedTotal: 169 }));
    const { body, htmlBody } = server.emails[0];
    expect(body).toContain('Each set has:\n  - Flower-shaped pineapple tarts\n  - Almond crisp cookies');
    expect(htmlBody).toContain('&bull; Almond crisp cookies');
    expect(htmlBody.match(/Each \w+ has:/g)).toHaveLength(1);
  });

  it('shows customer text in the receipt as text, never as markup', () => {
    const notes = '<a href="https://example.com">Win & claim</a>';
    server.call('placeOrder', order({ customer: { ...customer, notes } }));
    const { htmlBody } = server.emails[0];
    expect(htmlBody).toContain('&lt;a href=&quot;https://example.com&quot;&gt;Win &amp; claim&lt;/a&gt;');
    expect(htmlBody).not.toContain('<a ');
  });

  describe('planning a delivery', () => {
    const delivery = { date: '2027-02-05', remark: '=Call first' };
    const plan = (numbers, changes = {}, token = logIn()) =>
      server.call('planDelivery', { token, numbers, delivery: { ...delivery, ...changes } });
    const load = () => server.call('getSellerData', { token: logIn() }).result.orders.map((saved) => saved.delivery);
    beforeEach(() => [1, 2, 3].forEach(() => server.call('placeOrder', order())));

    it('gives several orders the same date and remark and leaves the others alone', () => {
      const none = { date: '', remark: '' };
      expect(load()).toEqual([none, none, none]);
      expect(plan(['CNY-0001', 'CNY-0003']).result.map(({ number }) => number)).toEqual(['CNY-0001', 'CNY-0003']);
      expect(load()).toEqual([delivery, none, delivery]);
      plan(['CNY-0001'], none);
      expect(load()).toEqual([delivery, none, none]);
    });

    it('keeps the plan when the order is edited, and never emails the remark', () => {
      const token = logIn();
      plan(['CNY-0001'], {}, token);
      const { items } = order();
      server.call('updateOrder', { token, number: 'CNY-0001', customer, items, status: 'Ready', isPaid: false });
      expect(load()[2]).toEqual(delivery);
      server.call('resendReceipt', { token, number: 'CNY-0001' });
      const { body, htmlBody } = server.emails.at(-1);
      expect(body).toContain('Delivery date: Fri, 5 Feb 2027');
      expect(body + htmlBody).not.toContain('Call first');
    });

    it('ignores a date that someone typed wrongly in the sheet', () => {
      server.sheets.get('Orders').rows[1][15] = 'next week';
      expect(load()[2].date).toBe('');
    });

    it.each([
      ['an unknown order', ['CNY-0001', 'CNY-0009'], {}],
      ['no orders', [], {}],
      ['a wrong date', ['CNY-0001'], { date: '2027-02-31' }],
      ['a long remark', ['CNY-0001'], { remark: 'a'.repeat(301) }],
    ])('refuses %s and changes nothing', (_, numbers, changes) => {
      expect(plan(numbers, changes).error).toBeTruthy();
      expect(load().every(({ date }) => date === '')).toBe(true);
    });

    it('can only be done by the seller', () => expect(plan(['CNY-0001'], {}, '').loginRequired).toBe(true));
  });

  describe('telling the customer how to pay', () => {
    const account = { method: "Touch 'n Go or DuitNow", number: '0120000000', name: 'Mei <Ling>' };
    beforeEach(() => server.sheets.get('Payment').rows.push([account.method, account.number, account.name]));

    it('shows the account after ordering and in the receipt', () => {
      expect(server.call('placeOrder', order()).result.paymentAccounts).toEqual([account]);
      const { body, htmlBody } = server.emails[0];
      expect(body).toContain("Touch 'n Go or DuitNow: 0120000000 (Mei <Ling>)");
      expect(body).toContain('Use CNY-0001 as the payment reference.');
      for (const text of ['How to pay', '0120000000', 'Mei &lt;Ling&gt;']) expect(htmlBody).toContain(text);
    });

    it('uses every row and skips rows without a number', () => {
      server.sheets.get('Payment').rows.push(['Cash', '', ''], ['Bank', '123', 'Mei']);
      const { paymentAccounts } = server.call('placeOrder', order()).result;
      expect(paymentAccounts.map(({ method }) => method)).toEqual([account.method, 'Bank']);
    });

    it('does not ask for a payment in a paid receipt or a seller alert', () => {
      const token = logIn();
      server.call('setOrderAlerts', { token, orderAlerts: { isOn: true, emails: ['a@example.com'] } });
      server.call('placeOrder', order());
      const { items } = order();
      server.call('updateOrder', { token, number: 'CNY-0001', customer, items, status: 'New', isPaid: true });
      server.call('resendReceipt', { token, number: 'CNY-0001' });
      expect(server.emails.map(({ body }) => body.includes('How to pay'))).toEqual([true, false, false]);
    });

    it('never stops an order when the sheet is missing', () => {
      server.sheets.delete('Payment');
      expect(server.call('placeOrder', order()).result).toMatchObject({ isEmailSent: true, paymentAccounts: [] });
      expect(server.emails[0].htmlBody).not.toContain('How to pay');
    });
  });

  describe('alerting the sellers about a new order', () => {
    const setAlerts = (orderAlerts, token = logIn()) => server.call('setOrderAlerts', { token, orderAlerts });
    const addSellers = (...emails) => setAlerts({ isOn: true, emails });

    it('sends one separate email with the details to everyone on the list', () => {
      addSellers('a@example.com', ' B@example.com ', 'b@example.com');
      const notes = '<b>Call me</b>';
      server.call('placeOrder', order({ customer: { ...customer, notes } }));

      expect(server.emails.map(({ to }) => to)).toEqual(['mei@example.com', 'a@example.com,b@example.com']);
      const { subject, body, htmlBody } = server.emails[1];
      expect(subject).toBe('New order CNY-0001 from Mei, RM58.00');
      for (const text of ['Set B', 'Almond crisp cookies', '0123456789', 'mei@example.com', 'RM58.00']) {
        expect(body).toContain(text);
        expect(htmlBody).toContain(text);
      }
      expect(htmlBody).toContain('&lt;b&gt;Call me&lt;/b&gt;');
    });

    it('sends nothing for the same order again, an edit or a resent receipt', () => {
      addSellers('a@example.com');
      const sent = order();
      server.call('placeOrder', sent);
      server.call('placeOrder', sent);
      const token = logIn();
      const { customer: details, items } = sent;
      server.call('updateOrder', {
        token,
        number: 'CNY-0001',
        customer: details,
        items,
        status: 'Ready',
        isPaid: true,
      });
      server.call('resendReceipt', { token, number: 'CNY-0001' });
      expect(server.emails.filter(({ to }) => to === 'a@example.com')).toHaveLength(1);
    });

    it('also alerts when the customer gave no email', () => {
      addSellers('a@example.com');
      server.call('placeOrder', order({ customer: { ...customer, email: '' } }));
      expect(server.emails.map(({ to }) => to)).toEqual(['a@example.com']);
    });

    it('is off at first and remembers the choice and the emails', () => {
      const load = () => server.call('getSellerData', { token: logIn() }).result.orderAlerts;
      expect(load()).toEqual({ isOn: false, emails: [] });
      for (const alerts of [
        { isOn: true, emails: ['a@example.com', 'b@example.com'] },
        { isOn: false, emails: ['b@example.com'] },
        { isOn: true, emails: [] },
      ]) {
        expect(setAlerts(alerts).result).toEqual(alerts);
        expect(load()).toEqual(alerts);
      }
    });

    it('sends nothing while it is off', () => {
      setAlerts({ isOn: false, emails: ['a@example.com'] });
      server.call('placeOrder', order());
      expect(server.emails).toHaveLength(1);
    });

    it.each([
      ['a wrong email', ['abc']],
      ['two emails in one', ['a@example.com,b@example.com']],
      ['too many emails', ['1', '2', '3', '4', '5', '6'].map((name) => `${name}@example.com`)],
      ['no list', undefined],
    ])('refuses %s', (_, emails) => expect(setAlerts({ isOn: true, emails }).error).toBeTruthy());

    it('can only be changed by the seller', () => {
      expect(setAlerts({ isOn: true, emails: ['a@example.com'] }, '').loginRequired).toBe(true);
    });

    it('never stops an order, even when the list is missing', () => {
      server.sheets.delete('Order alerts');
      expect(server.call('placeOrder', order()).result).toMatchObject({ number: 'CNY-0001', isEmailSent: true });
    });
  });

  describe('resending a receipt', () => {
    const resend = (number, token = logIn()) => server.call('resendReceipt', { token, number });

    it('sends the order with the changes made by the seller', () => {
      server.call('placeOrder', order());
      const token = logIn();
      const changes = { customer: { ...customer, email: 'new@example.com' }, items: order().items };
      server.call('updateOrder', { token, number: 'CNY-0001', ...changes, status: 'New', isPaid: true });

      expect(resend('CNY-0001', token).result).toBe(null);
      expect(server.emails).toHaveLength(2);
      expect(server.emails[1]).toMatchObject({ to: 'new@example.com', subject: server.emails[0].subject });
      expect(server.emails[1].body).toContain('Payment: Paid');
    });

    it('explains why a receipt was not sent', () => {
      server.call('placeOrder', order({ customer: { ...customer, email: '' } }));
      expect(resend('CNY-0001').error).toContain('no email');
      expect(resend('CNY-0009').error).toContain('does not exist');

      server.call('placeOrder', order());
      server.emails.isFull = true;
      expect(resend('CNY-0002').error).toContain('not sent');
    });

    it('can only be done by the seller', () => {
      server.call('placeOrder', order());
      expect(resend('CNY-0001', '').loginRequired).toBe(true);
      expect(server.emails).toHaveLength(1);
    });
  });

  it('asks for missing permissions during setup', () => {
    expect(server.permissionChecks()).toBe(1);
  });

  it('keeps the order when the email cannot be sent', () => {
    server.emails.isFull = true;
    const placed = server.call('placeOrder', order()).result;
    expect(placed).toMatchObject({ number: 'CNY-0001', isEmailSent: false });
    expect(server.sheets.get('Orders').rows).toHaveLength(2);
  });

  it('accepts orders from an app version that does not ask for an email yet', () => {
    const { email, ...olderCustomer } = customer;
    expect(server.call('placeOrder', order({ customer: olderCustomer })).result.isEmailSent).toBe(false);
    expect(server.emails).toHaveLength(0);
  });

  it('adds the email column to an older sheet and still reads its orders', () => {
    server.call('placeOrder', order());
    const { rows } = server.sheets.get('Orders');
    rows.forEach((row) => row.splice(14));
    expect(server.call('getSellerData', { token: logIn() }).result.orders[0].customer.email).toBe('');
    server.setup();
    expect(rows[0][14]).toBe('Email');
    expect(rows[1][0]).toBe('CNY-0001');
  });

  it('no longer lets anyone look up orders by phone number', () => {
    expect(server.call('findOrders', { phone: '0123456789' }).error).toBe('Unknown request.');
  });

  describe('with a last order date', () => {
    const setDate = (lastOrderDate, token = logIn()) => server.call('setLastOrderDate', { token, lastOrderDate });
    const malaysiaDate = (daysFromToday) =>
      new Date(Date.now() + (8 + daysFromToday * 24) * 3_600_000).toISOString().slice(0, 10);

    it('has no last date at first', () => expect(server.call('getCatalog').result.lastOrderDate).toBe(''));

    it('accepts orders until the end of that day and refuses them afterwards', () => {
      setDate(malaysiaDate(0));
      expect(server.call('getCatalog').result.lastOrderDate).toBe(malaysiaDate(0));
      expect(server.call('placeOrder', order()).result.number).toBe('CNY-0001');

      setDate(malaysiaDate(-1));
      expect(server.call('placeOrder', order()).error).toContain('closed');
      expect(server.sheets.get('Orders').rows).toHaveLength(2);

      setDate('');
      expect(server.call('placeOrder', order()).result.number).toBe('CNY-0002');
    });

    it('still confirms an order that was saved before closing', () => {
      const sent = order();
      server.call('placeOrder', sent);
      setDate(malaysiaDate(-1));
      expect(server.call('placeOrder', sent).result.number).toBe('CNY-0001');
    });

    it.each(['2027-02-31', 'tomorrow', '2027-13-01'])('refuses the date %s', (date) =>
      expect(setDate(date).error).toBeTruthy(),
    );

    it('can only be changed by the seller', () => expect(setDate('2027-01-01', '').loginRequired).toBe(true));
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
