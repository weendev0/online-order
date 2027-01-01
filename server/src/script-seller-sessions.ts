import { SellerSessions } from '../../projects/core/src';

export const PASSWORD_PROPERTY = 'SELLER_PASSWORD';
const SESSION_PREFIX = 'session:';
const SESSION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Keeps the password and the logged-in phones in the script's private properties. */
export class ScriptSellerSessions implements SellerSessions {
  constructor(
    private readonly properties: GoogleAppsScript.Properties.Properties,
    readonly excelUrl: string,
  ) {}

  logIn(password: string): string | null {
    const expected = this.properties.getProperty(PASSWORD_PROPERTY);
    if (!expected || password !== expected) return null;

    this.removeExpiredSessions();
    const token = Utilities.getUuid() + Utilities.getUuid();
    this.properties.setProperty(SESSION_PREFIX + token, String(Date.now() + SESSION_DAYS * DAY_MS));
    return token;
  }

  isValid(token: string): boolean {
    return token !== '' && Number(this.properties.getProperty(SESSION_PREFIX + token)) > Date.now();
  }

  logOut(token: string): void {
    this.properties.deleteProperty(SESSION_PREFIX + token);
  }

  private removeExpiredSessions(): void {
    for (const [key, expiresAt] of Object.entries(this.properties.getProperties())) {
      if (key.startsWith(SESSION_PREFIX) && Number(expiresAt) <= Date.now()) this.properties.deleteProperty(key);
    }
  }
}
