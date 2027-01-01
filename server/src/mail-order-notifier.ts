import { Order, OrderNotifier, OrderStore, findSetContents } from '../../projects/core/src';
import { OrderEmail, createOrderAlert, createReceipt } from './order-email';
import { TIME_ZONE } from './time-zone';

const SENDER_NAME = 'New Year Orders';

/** Sends from the Google account that owns the script. Google limits how many emails it can send each day. */
export class MailOrderNotifier implements OrderNotifier {
  constructor(private readonly store: Pick<OrderStore, 'getCatalog'>) {}

  sendSummary(order: Order): boolean {
    return this.send(order, createReceipt, [order.customer.email]);
  }

  alertSellers(order: Order, emails: readonly string[]): void {
    this.send(order, createOrderAlert, emails);
  }

  /** The order is already saved here, so a problem is only logged. */
  private send(order: Order, createEmail: typeof createReceipt, recipients: readonly string[]): boolean {
    try {
      const orderedAt = Utilities.formatDate(new Date(order.createdAt), TIME_ZONE, 'd MMM yyyy, h:mm a');
      const email: OrderEmail = createEmail(order, orderedAt, findSetContents(this.store.getCatalog().products));
      MailApp.sendEmail({ to: recipients.join(','), name: SENDER_NAME, ...email });
      return true;
    } catch (error) {
      console.error(`Could not send an email about ${order.number}`, error);
      return false;
    }
  }
}
