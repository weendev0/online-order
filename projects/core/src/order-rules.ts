import { CustomerDetails, FULFILMENT_METHODS, OrderReceipt } from './order';
import { UserError } from './user-error';

export const MAX_NAME_LENGTH = 100;
export const MAX_PHONE_LENGTH = 20;
export const MAX_TEXT_LENGTH = 300;

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '').length;
  return /^[\d+\- ]+$/.test(phone) && digits >= 8 && digits <= 15;
}

/** The same number can be typed as 012-345 6789, 0123456789 or +60 12-345 6789. */
export function isSamePhone(first: string, second: string): boolean {
  return toLocalDigits(first) === toLocalDigits(second);
}

/** Returns clean details, or throws a message the user can act on. */
export function validateCustomer(input: CustomerDetails): CustomerDetails {
  const name = clean(input.name, 'Name', MAX_NAME_LENGTH);
  const phone = clean(input.phone, 'Phone number', MAX_PHONE_LENGTH);
  if (!name) throw new UserError('Please enter a name.');
  if (!isValidPhone(phone)) throw new UserError('Please enter a valid phone number, such as 012-345 6789.');
  if (!FULFILMENT_METHODS.includes(input.fulfilment)) throw new UserError('Please choose pickup or delivery.');

  return {
    name,
    phone,
    fulfilment: input.fulfilment,
    address: input.fulfilment === 'Delivery' ? clean(input.address, 'Address', MAX_TEXT_LENGTH) : '',
    notes: clean(input.notes, 'Notes', MAX_TEXT_LENGTH),
  };
}

export function countsTowardsSales(order: OrderReceipt): boolean {
  return order.status !== 'Cancelled';
}

export function needsPreparing(order: OrderReceipt): boolean {
  return order.status === 'New' || order.status === 'Preparing';
}

function toLocalDigits(phone: string): string {
  return phone.replace(/\D/g, '').replace(/^60/, '0');
}

function clean(value: unknown, fieldName: string, maxLength: number): string {
  const text = String(value ?? '').trim();
  if (text.length > maxLength) throw new UserError(`${fieldName} can have at most ${maxLength} characters.`);
  return text;
}
