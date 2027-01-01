import { Order, OrderLine, SetContents, lineSubtotal } from '../../projects/core/src';
import { createReceiptHtml, toDetails } from './receipt-html';
import { toRinggit } from './to-ringgit';

export interface OrderEmail {
  readonly subject: string;
  /** Shown by email apps that do not display HTML. */
  readonly body: string;
  readonly htmlBody: string;
}

export function createOrderEmail(order: Order, orderedAt: string, setContents: SetContents): OrderEmail {
  return {
    subject: `新年快乐! Your order receipt ${order.number}`,
    body: createPlainText(order, orderedAt, setContents),
    htmlBody: createReceiptHtml(order, orderedAt, setContents),
  };
}

function createPlainText(order: Order, orderedAt: string, setContents: SetContents): string {
  const { number, customer, pricing } = order;
  return [
    `新年快乐! Happy New Year, ${customer.name}!`,
    '',
    `Thank you, we got your order ${number} (${orderedAt}).`,
    '',
    ...pricing.lines.flatMap((line) => toLineText(line, setContents.get(line.productId))),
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

function toLineText(line: OrderLine, contents: readonly string[] = []): string[] {
  return [
    line.productName,
    `  ${line.quantity} x ${toRinggit(line.unitPrice)} = ${toRinggit(lineSubtotal(line))}`,
    ...(contents.length > 0 ? [`  Each ${line.unit} has:`, ...contents.map((item) => `  - ${item}`)] : []),
  ];
}
