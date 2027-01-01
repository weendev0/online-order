import { Action, DEFAULT_CATALOG, LoginRequiredError, RequestHandler, UserError } from '../../projects/core/src';
import { MailOrderNotifier } from './mail-order-notifier';
import { PASSWORD_PROPERTY, ScriptSellerSessions } from './script-seller-sessions';
import { Cell, replaceRows } from './sheet-helpers';
import { SHEETS, SheetOrderStore, toProductRow } from './sheet-order-store';
import { SheetSettingsStore } from './sheet-settings-store';
import { TIME_ZONE } from './time-zone';

const SPREADSHEET_PROPERTY = 'SPREADSHEET_ID';
const RATE_WINDOW_SECONDS = 600;
/** Most requests of one kind in ten minutes, for all visitors together. */
const RATE_LIMITS: Partial<Record<Action, number>> = { logIn: 20, placeOrder: 100 };

/** Run by hand once, and after an update that adds a column. Keeps the existing rows and the seller password. */
export function setup(): void {
  // Google lets people leave out single permissions. Without this, a missing one only shows when an email fails.
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  spreadsheet.setSpreadsheetTimeZone(TIME_ZONE);

  for (const { name, headers } of Object.values(SHEETS)) {
    const existingSheet = spreadsheet.getSheetByName(name);
    const sheet = existingSheet ?? spreadsheet.insertSheet(name);
    sheet
      .getRange(1, 1, 1, headers.length)
      .setValues([[...headers]])
      .setFontWeight('bold');
    sheet.setFrozenRows(1);
    if (!existingSheet) replaceRows(sheet, startingRows(name));
  }

  const properties = PropertiesService.getScriptProperties();
  properties.setProperty(SPREADSHEET_PROPERTY, spreadsheet.getId());
  if (!properties.getProperty(PASSWORD_PROPERTY)) {
    properties.setProperty(PASSWORD_PROPERTY, Utilities.getUuid().replace(/-/g, '').slice(0, 12));
  }
  console.log(`Setup is done. Seller password: ${properties.getProperty(PASSWORD_PROPERTY)}`);
}

export function doGet(): GoogleAppsScript.Content.TextOutput {
  return ContentService.createTextOutput('The order service is running.');
}

/** Google always answers with status 200, so problems are reported inside the JSON. */
export function doPost(event: GoogleAppsScript.Events.DoPost): GoogleAppsScript.Content.TextOutput {
  try {
    const { action, input } = JSON.parse(event.postData.contents);
    checkRateLimit(action);
    return toJson({ result: createHandler().handle(action, input ?? {}) });
  } catch (error) {
    if (error instanceof UserError) {
      return toJson({ error: error.message, loginRequired: error instanceof LoginRequiredError });
    }
    console.error(error);
    return toJson({ error: 'Something went wrong. Please try again.' });
  }
}

function createHandler(): RequestHandler {
  const properties = PropertiesService.getScriptProperties();
  const spreadsheetId = properties.getProperty(SPREADSHEET_PROPERTY);
  if (!spreadsheetId) throw new Error('Run setup() first.');

  const excelUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=xlsx`;
  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  const store = new SheetOrderStore(spreadsheet);
  return new RequestHandler(
    store,
    new ScriptSellerSessions(properties, excelUrl),
    new MailOrderNotifier(store),
    new SheetSettingsStore(properties, spreadsheet),
    () => new Date(),
  );
}

function checkRateLimit(action: Action): void {
  const limit = RATE_LIMITS[action];
  if (!limit) return;

  const cache = CacheService.getScriptCache();
  const key = `rate:${action}:${Math.floor(Date.now() / 1000 / RATE_WINDOW_SECONDS)}`;
  const count = Number(cache.get(key)) + 1;
  cache.put(key, String(count), RATE_WINDOW_SECONDS);
  if (count > limit) throw new UserError('Too many tries. Please wait ten minutes and try again.');
}

function startingRows(sheetName: string): Cell[][] {
  const { products, promotion } = DEFAULT_CATALOG;
  if (sheetName === SHEETS.catalog.name) return products.map(toProductRow);
  if (sheetName === SHEETS.promotion.name) {
    return [[promotion.bundleSize, promotion.bundlePrice, promotion.isRepeatable ? 'Yes' : 'No']];
  }
  return [];
}

function toJson(body: object): GoogleAppsScript.Content.TextOutput {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
