/**
 * The web app address from Google Apps Script. It ends with /exec.
 * While this is empty, both apps run as a demo: orders stay in this browser.
 */
export const BACKEND_URL: string =
  'https://script.google.com/macros/s/AKfycbzCMDvo4Og5SYbzoBsDZh8_Q-C6BoR-NdB3DwNgRWuEjz5BHlutUZqmAUBuk-AppqdLrw/exec';

export const IS_DEMO = BACKEND_URL === '';
