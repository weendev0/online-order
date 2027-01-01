import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { EmailGroup, SetContents, countsTowardsSales, summariseOrders } from '@core';
import { RinggitPipe, SetContentsList } from '@ui';
import { DeliveryPlanForm } from './delivery-plan-form';

/** Everything one customer ordered, added up. A button shows the separate orders, which the parent puts inside. */
@Component({
  selector: 'app-email-group-card',
  imports: [DeliveryPlanForm, RinggitPipe, SetContentsList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h2 class="user-text">{{ group().email || 'No email' }}</h2>
      <p class="muted user-text">
        @if (group().email) {
          {{ group().orders[0].customer.name }} ·
        }
        {{ orderCountLabel() }}
      </p>
    </header>

    @if (totals().products.length > 0) {
      <ul>
        @for (product of totals().products; track product.productId) {
          <li>
            <b class="number">{{ product.totalOrdered }} ×</b> {{ product.productName }}
            <ui-set-contents-list [contents]="setContents().get(product.productId)" [unit]="product.unit" />
          </li>
        }
      </ul>
    }
    @if (cancelledCount() > 0) {
      <p class="muted">{{ cancelledCount() }} cancelled, not counted here.</p>
    }

    <div class="total">
      <strong>Total</strong>
      <div>
        <strong class="number">{{ totals().totalSales | ringgit }}</strong>
        @if (totals().unpaidAmount > 0) {
          <small class="number">{{ totals().unpaidAmount | ringgit }} not paid</small>
        } @else if (totals().orderCount > 0) {
          <small class="all-paid">✓ All paid</small>
        }
      </div>
    </div>

    <!-- Orders without an email can belong to different customers. -->
    @if (group().email && activeOrders().length > 0) {
      <app-delivery-plan-form [orders]="activeOrders()" />
    }

    <button type="button" class="button" [attr.aria-expanded]="isOpen()" (click)="isOpen.set(!isOpen())">
      {{ isOpen() ? 'Hide orders' : 'View ' + orderCountLabel() }}
    </button>
    @if (isOpen()) {
      <div class="orders"><ng-content /></div>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 12px;
      padding: 16px;
      border-radius: var(--radius-card);
      background: var(--color-gold-dim);
    }
    h2 {
      font-size: 18px;
    }
    ul {
      display: grid;
      gap: 6px;
    }
    .total {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--color-gold);
      font-size: 20px;
    }
    .total > div {
      text-align: right;
    }
    small {
      display: block;
      color: var(--color-accent-soft);
      font-size: 14px;
    }
    .all-paid {
      color: var(--color-good-ink);
    }
    .orders {
      display: grid;
      gap: 8px;
      margin: 0 -8px -8px;
    }
  `,
})
export class EmailGroupCard {
  readonly group = input.required<EmailGroup>();
  readonly setContents = input.required<SetContents>();

  protected readonly isOpen = signal(false);
  protected readonly activeOrders = computed(() => this.group().orders.filter(countsTowardsSales));
  /** Cancelled orders do not count, as in the totals at the top of the page. */
  protected readonly totals = computed(() => summariseOrders(this.group().orders));
  protected readonly cancelledCount = computed(() => this.group().orders.length - this.totals().orderCount);
  protected readonly orderCountLabel = computed(() => {
    const count = this.group().orders.length;
    return count === 1 ? '1 order' : `${count} orders`;
  });
}
