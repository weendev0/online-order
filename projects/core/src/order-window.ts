/** Malaysia is always 8 hours ahead of UTC, with no summer time. */
const MALAYSIA_OFFSET_MS = 8 * 60 * 60 * 1000;

/** Customers can order until the end of the last order date, in Malaysia time. An empty date never closes. */
export function isOrderingOpen(lastOrderDate: string, now: Date): boolean {
  const today = new Date(now.getTime() + MALAYSIA_OFFSET_MS).toISOString().slice(0, 10);
  return lastOrderDate === '' || today <= lastOrderDate;
}
