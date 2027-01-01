import { UserError } from './user-error';

/** Accepts a real date such as 2027-02-05, or empty for no date. */
export function validateDate(input: string): string {
  const date = String(input ?? '');
  if (date !== '' && !isRealDate(date)) throw new UserError('Please choose a valid date.');
  return date;
}

export function isRealDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const time = Date.parse(`${date}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(date); // Refuses 31 February.
}
