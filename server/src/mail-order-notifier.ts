import { Order, OrderNotifier } from '../../projects/core/src';
import { createOrderEmail } from './order-email';

const SENDER_NAME = 'New Year Orders';

/** Sends from the Google account that owns the script. Google limits how many emails it can send each day. */
export class MailOrderNotifier implements OrderNotifier {
  sendSummary(order: Order): boolean {
    try {
      MailApp.sendEmail({ to: order.customer.email, name: SENDER_NAME, ...createOrderEmail(order) });
      return true;
    } catch (error) {
      console.error(`Could not email the summary of ${order.number}`, error);
      return false;
    }
  }
}
