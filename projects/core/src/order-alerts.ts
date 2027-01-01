import { isValidEmail } from './order-rules';
import { UserError } from './user-error';

export const MAX_ALERT_EMAILS = 5;

/** Who gets an email for every new order. */
export interface OrderAlerts {
  readonly isOn: boolean;
  readonly emails: readonly string[];
}

/** Removes spaces and repeated emails. */
export function validateOrderAlerts({ isOn, emails }: OrderAlerts): OrderAlerts {
  if (!Array.isArray(emails)) throw new UserError('Please enter the emails again.');
  const cleanEmails = [...new Set(emails.map((email) => String(email).trim().toLowerCase()))];
  if (!cleanEmails.every(isValidEmail)) throw new UserError('Please enter a valid email, such as name@example.com.');
  if (cleanEmails.length > MAX_ALERT_EMAILS) throw new UserError(`You can add up to ${MAX_ALERT_EMAILS} emails.`);
  return { isOn: isOn === true, emails: cleanEmails };
}
