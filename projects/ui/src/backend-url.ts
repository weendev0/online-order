/**
 * The web app address from Google Apps Script. It ends with /exec.
 * While this is empty, both apps run as a demo: orders stay in this browser.
 */
export const BACKEND_URL: string =
  'https://script.google.com/macros/s/AKfycbzUZsi2_h2og-QVHaegLwR9ArVf_Gsmzn-RVdsdh-tevxxxCRiI9XsdwgA9WcVuf0XA/exec';

export const IS_DEMO = BACKEND_URL === '';
