import { OrderStatus } from '@core';

/** The next status and the words on the button that moves an order there. */
export const NEXT_STEPS: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  New: { status: 'Preparing', label: 'Start preparing' },
  Preparing: { status: 'Ready', label: 'Mark as ready' },
  Ready: { status: 'Completed', label: 'Complete order' },
};
