import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { CustomerDetails, OrderPricing, lineSubtotal } from '@core';
import { RinggitPipe, SetContentsList } from '@ui';
import { OrderDraft } from './order-draft';

/** Read-only items, total and customer details. Used before and after confirming. */
@Component({
  selector: 'app-order-details',
  imports: [RinggitPipe, SetContentsList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul>
      @for (line of pricing().lines; track line.productId) {
        <li>
          <div>
            {{ line.productName }}
            <small class="muted number">{{ line.quantity }} × {{ line.unitPrice | ringgit }}</small>
            <ui-set-contents-list [contents]="setContents().get(line.productId)" [unit]="line.unit" />
          </div>
          <span class="number">{{ lineSubtotal(line) | ringgit }}</span>
        </li>
      }
    </ul>
    <dl>
      @if (pricing().discount > 0) {
        <div>
          <dt>Subtotal</dt>
          <dd class="number">{{ pricing().subtotal | ringgit }}</dd>
        </div>
        <div class="discount">
          <dt>Promo discount</dt>
          <dd class="number">−{{ pricing().discount | ringgit }}</dd>
        </div>
      }
      <div class="sum">
        <dt>Total</dt>
        <dd class="number">{{ pricing().total | ringgit }}</dd>
      </div>
    </dl>
    @if (customer(); as customer) {
      <address>
        <strong class="user-text">{{ customer.name }}</strong>
        <span>{{ customer.phone }}</span>
        <span class="user-text">{{ customer.email }}</span>
        <span>{{ customer.fulfilment }}</span>
        @if (customer.fulfilment === 'Delivery') {
          <span class="user-text">{{ customer.address || 'Address to be confirmed' }}</span>
        }
        @if (customer.notes) {
          <span class="user-text">Notes: {{ customer.notes }}</span>
        }
      </address>
    }
  `,
  styles: `
    li,
    dl div {
      display: flex;
      justify-content: space-between;
      gap: 16px;
    }
    li {
      padding: 10px 0;
      border-bottom: 1px solid var(--color-border);
    }
    small {
      display: block;
    }
    dl {
      display: grid;
      gap: 4px;
      margin: 12px 0 0;
    }
    dd {
      margin: 0;
    }
    .discount {
      color: var(--color-good-ink);
      font-weight: 600;
    }
    .sum {
      font-size: 22px;
      font-weight: 800;
    }
    address {
      display: grid;
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid var(--color-border);
      font-style: normal;
    }
  `,
})
export class OrderDetails {
  readonly pricing = input.required<OrderPricing>();
  readonly customer = input<CustomerDetails>();
  protected readonly setContents = inject(OrderDraft).setContents;
  protected readonly lineSubtotal = lineSubtotal;
}
