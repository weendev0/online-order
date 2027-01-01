import {
  Order,
  OrderNotifier,
  OrderStore,
  PaymentAccount,
  SetContents,
  findSetContents,
} from '../../projects/core/src';
import { OrderEmail, createOrderAlert, createReceipt } from './order-email';
import { TIME_ZONE } from './time-zone';

const SENDER_NAME = 'New Year Orders';

type CreateEmail = (orderedAt: string, setContents: SetContents) => OrderEmail;

/** Sends from the Google account that owns the script. Google limits how many emails it can send each day. */
export class MailOrderNotifier implements OrderNotifier {
  constructor(private readonly store: Pick<OrderStore, 'getCatalog'>) {}

  sendSummary(order: Order, paymentAccounts: readonly PaymentAccount[]): boolean {
    return this.send(order, [order.customer.email], (orderedAt, setContents) =>
      createReceipt(order, orderedAt, setContents, paymentAccounts),
    );
  }

  alertSellers(order: Order, emails: readonly string[]): void {
    this.send(order, emails, (orderedAt, setContents) => createOrderAlert(order, orderedAt, setContents));
  }

  /** The order is already saved here, so a problem is only logged. */
  private send(order: Order, recipients: readonly string[], createEmail: CreateEmail): boolean {
    try {
      const orderedAt = Utilities.formatDate(new Date(order.createdAt), TIME_ZONE, 'd MMM yyyy, h:mm a');
      const email = createEmail(orderedAt, findSetContents(this.store.getCatalog().products));
      MailApp.sendEmail({ to: recipients.join(','), name: SENDER_NAME, ...email });
      return true;
    } catch (error) {
      console.error(`Could not send an email about ${order.number}`, error);
      return false;
    }
  }
}
