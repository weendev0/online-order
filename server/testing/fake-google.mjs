// A small in-memory stand-in for the parts of Google Apps Script the server uses.
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

/** Mimics Sheets: a leading apostrophe means text, and "=" without it would become a formula. */
function toCell(value) {
  if (typeof value !== 'string') return value;
  if (value.startsWith("'")) return value.slice(1);
  if (value.startsWith('=')) throw new Error(`Formula written to the sheet: ${value}`);
  return value !== '' && !Number.isNaN(Number(value)) ? Number(value) : value;
}

class FakeSheet {
  rows = [];
  getLastRow() {
    return this.rows.findLastIndex((row) => row?.some((cell) => cell !== '')) + 1;
  }
  getLastColumn() {
    return Math.max(0, ...this.rows.map((row) => row?.length ?? 0));
  }
  setFrozenRows() {}
  getRange(top, left, height, width) {
    const sheet = this;
    const each = (change) => {
      for (let r = 0; r < height; r++) {
        const row = (sheet.rows[top - 1 + r] ??= []);
        for (let c = 0; c < width; c++) row[left - 1 + c] = change(r, c);
      }
    };
    return {
      getValues: () =>
        Array.from({ length: height }, (_, r) =>
          Array.from({ length: width }, (_, c) => sheet.rows[top - 1 + r]?.[left - 1 + c] ?? ''),
        ),
      setValues(values) {
        if (values.length !== height || values.some((row) => row.length !== width)) throw new Error('Wrong range size');
        each((r, c) => toCell(values[r][c]));
        return this;
      },
      clearContent: () => each(() => ''),
      setFontWeight: () => undefined,
    };
  }
}

export function loadServer(codePath = 'server/Code.gs') {
  const sheets = new Map();
  const properties = new Map();
  const cache = new Map();
  const emails = [];
  let permissionChecks = 0;
  const spreadsheet = {
    getId: () => 'sheet-id',
    setSpreadsheetTimeZone() {},
    getSheetByName: (name) => sheets.get(name) ?? null,
    insertSheet: (name) => sheets.set(name, new FakeSheet()).get(name),
  };
  const output = (content) => ({ content, setMimeType: () => output(content) });

  const context = vm.createContext({
    console: { log() {}, error: console.error },
    Date,
    SpreadsheetApp: { getActiveSpreadsheet: () => spreadsheet, openById: () => spreadsheet, flush() {} },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key) => properties.get(key) ?? null,
        setProperty: (key, value) => properties.set(key, value),
        deleteProperty: (key) => properties.delete(key),
        getProperties: () => Object.fromEntries(properties),
      }),
    },
    CacheService: {
      getScriptCache: () => ({ get: (key) => cache.get(key) ?? null, put: (key, value) => cache.set(key, value) }),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    ScriptApp: { AuthMode: { FULL: 'FULL' }, requireAllScopes: () => permissionChecks++ },
    MailApp: {
      sendEmail(email) {
        if (emails.isFull) throw new Error('Service invoked too many times for one day: email.');
        emails.push(email);
      },
    },
    Utilities: { getUuid: randomUUID, formatDate: () => '1 Jan 2027, 8:30 PM' },
    ContentService: { createTextOutput: output, MimeType: { JSON: 'json' } },
  });
  vm.runInContext(readFileSync(codePath, 'utf8'), context);
  context.setup();

  return {
    sheets,
    emails,
    permissionChecks: () => permissionChecks,
    password: properties.get('SELLER_PASSWORD'),
    setup: () => context.setup(),
    post: (contents) => context.doPost({ postData: { contents } }).content,
    call: (action, input) =>
      JSON.parse(context.doPost({ postData: { contents: JSON.stringify({ action, input }) } }).content),
  };
}
