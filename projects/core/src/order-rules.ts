import { CustomerDetails, FULFILMENT_METHODS, Order } from './order';
import { UserError } from './user-error';

export const MAX_NAME_LENGTH = 100;
export const MAX_PHONE_LENGTH = 20;
/** The longest address that email allows. */
export const MAX_EMAIL_LENGTH = 254;
export const MAX_TEXT_LENGTH = 300;

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '').length;
  return /^[\d+\- ]+$/.test(phone) && digits >= 8 && digits <= 15;
}

/** Allows one address only: a comma or space could add more receivers. */
export function isValidEmail(email: string): boolean {
  return /^[^\s@,;:<>()"]+@[^\s@,;:<>()"]+\.[^\s@,;:<>()"]+$/.test(email);
}

/** Returns clean details, or throws a message the user can act on. */
export function validateCustomer(input: CustomerDetails): CustomerDetails {
  const name = cleanText(input.name, 'Name', MAX_NAME_LENGTH);
  const phone = cleanText(input.phone, 'Phone number', MAX_PHONE_LENGTH);
  const email = cleanText(input.email, 'Email', MAX_EMAIL_LENGTH);
  if (!name) throw new UserError('Please enter a name.');
  if (!isValidPhone(phone)) throw new UserError('Please enter a valid phone number, such as 012-345 6789.');
  if (email && !isValidEmail(email)) throw new UserError('Please enter a valid email, such as name@example.com.');
  if (!FULFILMENT_METHODS.includes(input.fulfilment)) throw new UserError('Please choose pickup or delivery.');

  return {
    name,
    phone,
    email,
    fulfilment: input.fulfilment,
    address: input.fulfilment === 'Delivery' ? cleanText(input.address, 'Address', MAX_TEXT_LENGTH) : '',
    notes: cleanText(input.notes, 'Notes', MAX_TEXT_LENGTH),
  };
}

export function countsTowardsSales(order: Order): boolean {
  return order.status !== 'Cancelled';
}

export function needsPreparing(order: Order): boolean {
  return order.status === 'New' || order.status === 'Preparing';
}

export function cleanText(value: unknown, fieldName: string, maxLength: number): string {
  const text = String(value ?? '').trim();
  if (text.length > maxLength) throw new UserError(`${fieldName} can have at most ${maxLength} characters.`);
  return text;
}
