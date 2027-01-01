import { isRealDate } from '../../projects/core/src';
import { TIME_ZONE } from './time-zone';

export type Cell = string | number | boolean | Date;

/**
 * Marks a value as plain text. Without the leading apostrophe, Google Sheets would run a
 * customer's "=..." as a formula and drop the first 0 of a phone number. Sheets does not show it.
 */
export function text(value: string): string {
  return value === '' ? '' : `'${value}`;
}

/** All rows below the header. */
export function readRows(sheet: GoogleAppsScript.Spreadsheet.Sheet): Cell[][] {
  const rowCount = sheet.getLastRow() - 1;
  return rowCount > 0 ? sheet.getRange(2, 1, rowCount, sheet.getLastColumn()).getValues() : [];
}

export function replaceRows(sheet: GoogleAppsScript.Spreadsheet.Sheet, rows: Cell[][]): void {
  const oldRowCount = sheet.getLastRow() - 1;
  if (oldRowCount > 0) sheet.getRange(2, 1, oldRowCount, sheet.getLastColumn()).clearContent();
  if (rows.length > 0) sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

export function isYes(value: Cell | undefined): boolean {
  return (
    String(value ?? '')
      .trim()
      .toLowerCase() === 'yes'
  );
}

/** A day such as 2027-02-05, also when someone typed it in the sheet as a date. Empty for anything else. */
export function toDay(value: Cell | undefined): string {
  const day = value instanceof Date ? Utilities.formatDate(value, TIME_ZONE, 'yyyy-MM-dd') : String(value ?? '');
  return isRealDate(day) ? day : '';
}
