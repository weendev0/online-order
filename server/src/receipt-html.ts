import { Order, OrderLine, PaymentAccount, SetContents, lineSubtotal } from '../../projects/core/src';
import { Html, html } from './html';
import { toRinggit } from './to-ringgit';

// Email apps ignore style sheets and modern layout, so the receipt uses tables and inline styles.
const RED = '#b3161f';
const DEEP_RED = '#7f0d15';
const GOLD = '#f2b632';
const CREAM = '#fffaf0';
const INK = '#2d1210';
const SOFT_INK = '#75534f';
const GREEN = '#14573b';
const FONT = "font-family:'Helvetica Neue',Arial,'PingFang SC','Microsoft YaHei',sans-serif";
const DASHED = 'border-top:2px dashed #e3c98f';
const TABLE = 'width="100%" cellpadding="0" cellspacing="0" role="presentation"';

type Detail = readonly [label: string, value: string];

/** The words that differ between the customer's receipt and the seller's alert. */
export interface ReceiptWording {
  readonly greeting: string;
  readonly label: string;
  readonly message: string;
  /** Where to pay. Empty when the email should not ask for a payment. */
  readonly payTo: readonly PaymentAccount[];
  /** Shown below the total. */
  readonly details: readonly Detail[];
  readonly footer: readonly string[];
}

/** A red and gold New Year receipt. Lanterns and packets are written as codes because MailApp can garble emoji. */
export function createReceiptHtml(
  order: Order,
  orderedAt: string,
  setContents: SetContents,
  wording: ReceiptWording,
): string {
  const { number, pricing } = order;
  const table = { markup: TABLE };

  return html`<!doctype html>
    <html lang="en">
      <body style="margin:0;padding:0;background:#fbe6e3">
        <table ${table} style="background:#fbe6e3;${FONT};color:${INK}">
          <tr>
            <td align="center" style="padding:24px 12px">
              <table
                ${table}
                style="max-width:480px;background:${CREAM};border:2px solid ${GOLD};border-radius:16px;overflow:hidden"
              >
                <tr>
                  <td
                    align="center"
                    bgcolor="${RED}"
                    style="padding:28px 20px 24px;background:${RED};color:#ffffff;border-bottom:4px solid ${GOLD}"
                  >
                    <div style="font-size:30px;line-height:36px">&#127982; &#129511; &#127982;</div>
                    <div
                      style="padding-top:8px;font-size:34px;line-height:42px;font-weight:bold;letter-spacing:6px;color:${GOLD}"
                    >
                      新年快乐
                    </div>
                    <div style="padding-top:4px;font-size:16px">${wording.greeting}</div>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 24px 16px">
                    <div style="font-size:14px;color:${SOFT_INK}">${wording.label}</div>
                    <div style="font-size:28px;line-height:36px;font-weight:bold;color:${RED}">${number}</div>
                    <div style="font-size:14px;color:${SOFT_INK}">${orderedAt}</div>
                    <div style="padding-top:12px;font-size:16px">${wording.message}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:0 24px">
                    <table ${table} style="${DASHED};font-size:15px">
                      ${pricing.lines.map((line) => toLineRow(line, setContents.get(line.productId)))}
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:8px 24px 0">
                    <table ${table} style="${DASHED};font-size:15px">
                      ${pricing.discount > 0 ? [toTotalRow('Subtotal', toRinggit(pricing.subtotal), INK), toTotalRow('Promo discount', `-${toRinggit(pricing.discount)}`, GREEN)] : []}
                      <tr>
                        <td style="padding:12px 0;font-size:20px;font-weight:bold">Total</td>
                        <td
                          align="right"
                          style="padding:12px 0;font-size:24px;font-weight:bold;color:${RED};white-space:nowrap"
                        >
                          ${toRinggit(pricing.total)}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                ${toPaymentRow(order, wording.payTo)}
                <tr>
                  <td style="padding:0 24px 24px">
                    <table ${table} style="${DASHED};font-size:15px">
                      <tr>
                        <td colspan="2" style="height:8px"></td>
                      </tr>
                      ${wording.details.map(([label, value]) => toDetailRow(label, value))}
                    </table>
                  </td>
                </tr>
                <tr>
                  <td
                    align="center"
                    bgcolor="${DEEP_RED}"
                    style="padding:20px;background:${DEEP_RED};color:#ffffff;font-size:14px;line-height:22px"
                  >
                    <div style="font-size:20px;line-height:28px;font-weight:bold;letter-spacing:3px;color:${GOLD}">
                      恭喜发财 · 万事如意
                    </div>
                    ${wording.footer.map((line) => html`<div style="padding-top:8px">${line}</div>`)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>`.markup;
}

function toLineRow(line: OrderLine, contents: readonly string[] = []): Html {
  return html`<tr>
    <td style="padding:12px 12px 0 0;vertical-align:top">
      <b>${line.productName}</b><br />
      <span style="font-size:14px;color:${SOFT_INK}">${line.quantity} x ${toRinggit(line.unitPrice)}</span
      >${toContents(line.unit, contents)}
    </td>
    <td align="right" style="padding:12px 0 0;vertical-align:top;white-space:nowrap">
      ${toRinggit(lineSubtotal(line))}
    </td>
  </tr>`;
}

function toContents(unit: string, contents: readonly string[]): Html | readonly Html[] {
  if (contents.length === 0) return [];
  return html`<div style="padding-top:4px;font-size:14px;line-height:20px;color:${SOFT_INK}">
    Each ${unit} has:${contents.map((item) => html`<br />&bull; ${item}`)}
  </div>`;
}

function toPaymentRow({ number, pricing }: Order, accounts: readonly PaymentAccount[]): Html | readonly Html[] {
  if (accounts.length === 0) return [];
  return html`<tr>
    <td style="padding:4px 24px 20px">
      <div style="padding:16px;background:#fdf0cd;border-radius:12px;font-size:15px;line-height:22px;text-align:center">
        <div style="font-size:18px;font-weight:bold;color:${RED}">How to pay</div>
        <div>Please pay <b>${toRinggit(pricing.total)}</b> to:</div>
        ${accounts.map(toAccount)}
        <div style="padding-top:10px">Use <b>${number}</b> as the payment reference.</div>
      </div>
    </td>
  </tr>`;
}

function toAccount({ method, number, name }: PaymentAccount): Html {
  return html`<div style="padding-top:10px">
    ${method}<br />
    <b style="font-size:22px;line-height:30px">${number}</b><br />
    ${name}
  </div>`;
}

function toTotalRow(label: string, amount: string, color: string): Html {
  return html`<tr>
    <td style="padding:10px 0 0;color:${color}">${label}</td>
    <td align="right" style="padding:10px 0 0;color:${color};white-space:nowrap">${amount}</td>
  </tr>`;
}

function toDetailRow(label: string, value: string): Html {
  return html`<tr>
    <td width="90" style="padding:4px 12px 4px 0;vertical-align:top;color:${SOFT_INK}">${label}</td>
    <td style="padding:4px 0;vertical-align:top;word-break:break-word">${value}</td>
  </tr>`;
}

/** What the customer entered, and whether it is paid. */
export function toDetails({ customer, isPaid, delivery }: Order): Detail[] {
  const details: Detail[] = [
    ['Name', customer.name],
    ['Phone', customer.phone],
    ['Method', customer.fulfilment],
  ];
  if (customer.fulfilment === 'Delivery') details.push(['Address', customer.address || 'To be confirmed']);
  if (delivery.date) details.push([`${customer.fulfilment} date`, toReadableDate(delivery.date)]);
  if (customer.notes) details.push(['Notes', customer.notes]);
  details.push(['Payment', isPaid ? 'Paid' : 'Not paid yet']);
  return details;
}

/** Turns 2027-02-05 into "Fri, 5 Feb 2027". */
function toReadableDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
