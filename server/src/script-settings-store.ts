import { SettingsStore } from '../../projects/core/src';

const LAST_ORDER_DATE_PROPERTY = 'LAST_ORDER_DATE';

/** Keeps the seller's settings in the script's private properties. */
export class ScriptSettingsStore implements SettingsStore {
  constructor(private readonly properties: GoogleAppsScript.Properties.Properties) {}

  getLastOrderDate(): string {
    return this.properties.getProperty(LAST_ORDER_DATE_PROPERTY) ?? '';
  }

  setLastOrderDate(date: string): void {
    this.properties.setProperty(LAST_ORDER_DATE_PROPERTY, date);
  }
}
