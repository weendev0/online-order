import { Order, OrderNotifier } from '../../projects/core/src';
import { createOrderEmail } from './order-email';
import { TIME_ZONE } from './time-zone';

const SENDER_NAME = 'New Year Orders';

/** Sends from the Google account that owns the script. Google limits how many emails it can send each day. */
export class MailOrderNotifier implements OrderNotifier {
  sendSummary(order: Order): boolean {
    try {
      const orderedAt = Utilities.formatDate(new Date(order.createdAt), TIME_ZONE, 'd MMM yyyy, h:mm a');
      MailApp.sendEmail({ to: order.customer.email, name: SENDER_NAME, ...createOrderEmail(order, orderedAt) });
      return true;
    } catch (error) {
      console.error(`Could not email the summary of ${order.number}`, error);
      return false;
    }
  }
}
