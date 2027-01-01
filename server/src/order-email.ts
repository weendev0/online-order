import { Order, lineSubtotal } from '../../projects/core/src';

export interface OrderEmail {
  readonly subject: string;
  readonly body: string;
}

/** Plain text, so nothing a customer types can turn into a link or a layout of its own. */
export function createOrderEmail({ number, customer, pricing }: Order): OrderEmail {
  const body = [
    `Hi ${customer.name},`,
    '',
    `Thank you, we got your order ${number}.`,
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
    `Phone: ${customer.phone}`,
    `Method: ${customer.fulfilment}`,
    ...(customer.fulfilment === 'Delivery' ? [`Address: ${customer.address || 'To be confirmed'}`] : []),
    ...(customer.notes ? [`Notes: ${customer.notes}`] : []),
    '',
    'To change your order, please contact us.',
  ].join('\n');

  return { subject: `Your New Year order ${number}`, body };
}

function toRinggit(amount: number): string {
  return `RM${amount.toFixed(2)}`;
}
