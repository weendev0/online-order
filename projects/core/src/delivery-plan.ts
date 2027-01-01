import { cleanText, MAX_TEXT_LENGTH } from './order-rules';
import { validateDate } from './real-date';

/** What the seller plans for an order. Only the date is ever shown to the customer. */
export interface DeliveryPlan {
  /** Such as 2027-02-05. Empty when not planned yet. */
  readonly date: string;
  readonly remark: string;
}

export const NO_DELIVERY_PLAN: DeliveryPlan = { date: '', remark: '' };

export function validateDeliveryPlan(input: DeliveryPlan): DeliveryPlan {
  return { date: validateDate(input?.date), remark: cleanText(input?.remark, 'Remark', MAX_TEXT_LENGTH) };
}
