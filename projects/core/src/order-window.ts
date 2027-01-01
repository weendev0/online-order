import { UserError } from './user-error';

/** Malaysia is always 8 hours ahead of UTC, with no summer time. */
const MALAYSIA_OFFSET_MS = 8 * 60 * 60 * 1000;

/** Customers can order until the end of the last order date, in Malaysia time. An empty date never closes. */
export function isOrderingOpen(lastOrderDate: string, now: Date): boolean {
  const today = new Date(now.getTime() + MALAYSIA_OFFSET_MS).toISOString().slice(0, 10);
  return lastOrderDate === '' || today <= lastOrderDate;
}

/** Accepts a real date such as 2027-02-05, or empty for no last date. */
export function validateLastOrderDate(input: string): string {
  const date = String(input ?? '');
  if (date !== '' && !isRealDate(date)) throw new UserError('Please choose a valid date.');
  return date;
}

function isRealDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const time = Date.parse(`${date}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(date); // Refuses 31 February.
}
