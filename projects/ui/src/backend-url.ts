/**
 * The web app address from Google Apps Script. It ends with /exec.
 * While this is empty, both apps run as a demo: orders stay in this browser.
 */
export const BACKEND_URL: string = '';

export const IS_DEMO = BACKEND_URL === '';
