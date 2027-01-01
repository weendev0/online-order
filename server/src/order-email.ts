import { Order, OrderLine, PaymentAccount, SetContents, lineSubtotal } from '../../projects/core/src';
import { ReceiptWording, createReceiptHtml, toDetails } from './receipt-html';
import { toRinggit } from './to-ringgit';

interface Wording extends ReceiptWording {
  readonly subject: string;
}

export interface OrderEmail {
  readonly subject: string;
  /** Shown by email apps that do not display HTML. */
  readonly body: string;
  readonly htmlBody: string;
}

/** The customer's receipt. It says how to pay until the order is paid. */
export function createReceipt(
  order: Order,
  orderedAt: string,
  setContents: SetContents,
  paymentAccounts: readonly PaymentAccount[],
): OrderEmail {
  return createEmail(order, orderedAt, setContents, {
    subject: `新年快乐! Your order receipt ${order.number}`,
    greeting: `Happy New Year, ${order.customer.name}!`,
    label: 'Order receipt',
    message: 'Thank you, we got your order.',
    payTo: order.isPaid ? [] : paymentAccounts,
    details: toDetails(order),
    footer: ['Wishing you and your family a prosperous new year.', 'To change your order, please contact us.'],
  });
}

/** Tells the sellers about a new order. */
export function createOrderAlert(order: Order, orderedAt: string, setContents: SetContents): OrderEmail {
  const { number, customer, pricing } = order;
  return createEmail(order, orderedAt, setContents, {
    subject: `New order ${number} from ${customer.name.replace(/\s+/g, ' ')}, ${toRinggit(pricing.total)}`,
    greeting: 'You have a new order!',
    label: 'New order',
    message: `From ${customer.name}`,
    payTo: [],
    details: [...toDetails(order), ['Email', customer.email || 'No email']],
    footer: ['Open the seller app to prepare this order.'],
  });
}

function createEmail(order: Order, orderedAt: string, setContents: SetContents, wording: Wording): OrderEmail {
  return {
    subject: wording.subject,
    body: createPlainText(order, orderedAt, setContents, wording),
    htmlBody: createReceiptHtml(order, orderedAt, setContents, wording),
  };
}

function createPlainText(order: Order, orderedAt: string, setContents: SetContents, wording: Wording): string {
  const { number, pricing } = order;
  return [
    `新年快乐! ${wording.greeting}`,
    '',
    `${wording.label} ${number} (${orderedAt})`,
    wording.message,
    '',
    ...pricing.lines.flatMap((line) => toLineText(line, setContents.get(line.productId))),
    '',
    ...(pricing.discount > 0
      ? [`Subtotal: ${toRinggit(pricing.subtotal)}`, `Promo discount: -${toRinggit(pricing.discount)}`]
      : []),
    `Total: ${toRinggit(pricing.total)}`,
    '',
    ...toPaymentText(order, wording.payTo),
    ...wording.details.map(([label, value]) => `${label}: ${value}`),
    '',
    ...wording.footer,
  ].join('\n');
}

function toPaymentText({ number, pricing }: Order, accounts: readonly PaymentAccount[]): string[] {
  if (accounts.length === 0) return [];
  return [
    `How to pay: please pay ${toRinggit(pricing.total)} to`,
    ...accounts.map(({ method, number: accountNumber, name }) => `  ${method}: ${accountNumber} (${name})`),
    `Use ${number} as the payment reference.`,
    '',
  ];
}

function toLineText(line: OrderLine, contents: readonly string[] = []): string[] {
  return [
    line.productName,
    `  ${line.quantity} x ${toRinggit(line.unitPrice)} = ${toRinggit(lineSubtotal(line))}`,
    ...(contents.length > 0 ? [`  Each ${line.unit} has:`, ...contents.map((item) => `  - ${item}`)] : []),
  ];
}
