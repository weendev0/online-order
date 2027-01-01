import { OrderAlerts, SettingsStore } from '../../projects/core/src';
import { isYes, readRows, replaceRows, text } from './sheet-helpers';
import { SHEETS } from './sheet-order-store';

const LAST_ORDER_DATE_PROPERTY = 'LAST_ORDER_DATE';

/** Keeps the last order date in the script's private properties and the alert emails in their own sheet. */
export class SheetSettingsStore implements SettingsStore {
  constructor(
    private readonly properties: GoogleAppsScript.Properties.Properties,
    private readonly spreadsheet: GoogleAppsScript.Spreadsheet.Spreadsheet,
  ) {}

  getLastOrderDate(): string {
    return this.properties.getProperty(LAST_ORDER_DATE_PROPERTY) ?? '';
  }

  setLastOrderDate(date: string): void {
    this.properties.setProperty(LAST_ORDER_DATE_PROPERTY, date);
  }

  /** Alerts are off when the sheet is missing, so they can never stop an order. */
  getOrderAlerts(): OrderAlerts {
    const sheet = this.alertsSheet();
    const rows = sheet ? readRows(sheet) : [];
    return {
      isOn: isYes(rows[0]?.[1]),
      emails: rows.map(([email]) => String(email).trim()).filter((email) => email !== ''),
    };
  }

  /** The first row also says whether the alerts are on. */
  setOrderAlerts({ isOn, emails }: OrderAlerts): void {
    const sheet = this.alertsSheet() ?? this.spreadsheet.insertSheet(SHEETS.alerts.name);
    sheet.getRange(1, 1, 1, SHEETS.alerts.headers.length).setValues([[...SHEETS.alerts.headers]]);
    const [firstEmail = '', ...otherEmails] = emails;
    replaceRows(sheet, [[text(firstEmail), isOn ? 'Yes' : 'No'], ...otherEmails.map((email) => [text(email), ''])]);
  }

  private alertsSheet(): GoogleAppsScript.Spreadsheet.Sheet | null {
    return this.spreadsheet.getSheetByName(SHEETS.alerts.name);
  }
}
