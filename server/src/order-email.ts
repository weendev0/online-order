import { Order, lineSubtotal } from '../../projects/core/src';
import { createReceiptHtml, toDetails } from './receipt-html';
import { toRinggit } from './to-ringgit';

export interface OrderEmail {
  readonly subject: string;
  /** Shown by email apps that do not display HTML. */
  readonly body: string;
  readonly htmlBody: string;
}

export function createOrderEmail(order: Order, orderedAt: string): OrderEmail {
  return {
    subject: `新年快乐! Your order receipt ${order.number}`,
    body: createPlainText(order, orderedAt),
    htmlBody: createReceiptHtml(order, orderedAt),
  };
}

function createPlainText(order: Order, orderedAt: string): string {
  const { number, customer, pricing } = order;
  return [
    `新年快乐! Happy New Year, ${customer.name}!`,
    '',
    `Thank you, we got your order ${number} (${orderedAt}).`,
    '',
    ...pricing.lines.map(
      (line) =>
        `${line.productName}\n  ${line.quantity} x ${toRinggit(line.unitPrice)} = ${toRinggit(lineSubtotal(line))}`,
    ),
    '',
    ...(pricing.discount > 0
      ? [`Subtotal: ${toRinggit(pricing.subtotal)}`, `Promo discount: -${toRinggit(pricing.discount)}`]
      : []),
    `Total: ${toRinggit(pricing.total)}`,
    '',
    ...toDetails(order).map(([label, value]) => `${label}: ${value}`),
    '',
    'To change your order, please contact us.',
  ].join('\n');
}
