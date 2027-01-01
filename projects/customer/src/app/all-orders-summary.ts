import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { OrderReceipt, countsTowardsSales, roundToSen, sum, summariseOrders } from '@core';
import { RinggitPipe } from '@ui';

/** Adds up every order that is not cancelled: the amount, the promo savings and the quantity of each item. */
@Component({
  selector: 'app-all-orders-summary',
  imports: [RinggitPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>All your orders</h2>
    <dl>
      <div>
        <dt>Orders</dt>
        <dd class="number">{{ summary().orderCount }}</dd>
      </div>
      @if (savings() > 0) {
        <div class="savings">
          <dt>Saved with the promo</dt>
          <dd class="number">{{ savings() | ringgit }}</dd>
        </div>
      }
      <div class="sum">
        <dt>Total</dt>
        <dd class="number">{{ summary().totalSales | ringgit }}</dd>
      </div>
    </dl>
    <h3>Items in all orders</h3>
    <ul>
      @for (product of summary().products; track product.productId) {
        <li>
          <span>{{ product.productName }}</span>
          <span class="number">{{ product.totalOrdered }} {{ product.unit }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    dl {
      display: grid;
      gap: 4px;
      margin: 12px 0 16px;
    }
    dl div,
    li {
      display: flex;
      justify-content: space-between;
      gap: 16px;
    }
    dd {
      margin: 0;
    }
    .savings {
      color: var(--color-good-ink);
      font-weight: 600;
    }
    .sum {
      font-size: 22px;
      font-weight: 800;
    }
    li {
      padding: 10px 0;
      border-bottom: 1px solid var(--color-border);
    }
    li:last-child {
      padding-bottom: 0;
      border: 0;
    }
  `,
})
export class AllOrdersSummary {
  readonly orders = input.required<readonly OrderReceipt[]>();
  protected readonly summary = computed(() => summariseOrders(this.orders()));
  protected readonly savings = computed(() =>
    roundToSen(
      sum(
        this.orders()
          .filter(countsTowardsSales)
          .map((order) => order.pricing.discount),
      ),
    ),
  );
}
