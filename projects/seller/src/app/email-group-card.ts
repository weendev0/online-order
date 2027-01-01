import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { EmailGroup, summariseOrders } from '@core';
import { RinggitPipe } from '@ui';

/** One customer's email with their totals. Tap to open the orders, which the parent puts inside. */
@Component({
  selector: 'app-email-group-card',
  imports: [RinggitPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <details [open]="startsOpen()">
      <summary>
        <span>
          <strong class="user-text">{{ group().email || 'No email' }}</strong>
          <small class="muted user-text">
            @if (group().email) {
              {{ group().orders[0].customer.name }} ·
            }
            {{ group().orders.length }} {{ group().orders.length === 1 ? 'order' : 'orders' }}
          </small>
        </span>
        <span class="amount">
          <strong class="number">{{ totals().totalSales | ringgit }}</strong>
          @if (totals().unpaidAmount > 0) {
            <small class="number">{{ totals().unpaidAmount | ringgit }} not paid</small>
          } @else if (totals().orderCount > 0) {
            <small class="all-paid">✓ All paid</small>
          }
        </span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <div class="orders"><ng-content /></div>
    </details>
  `,
  styles: `
    :host {
      display: block;
      border-radius: var(--radius-card);
      background: var(--color-gold-dim);
    }
    summary {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto 20px;
      gap: 10px;
      align-items: center;
      padding: 16px;
      cursor: pointer;
      list-style: none;
    }
    summary::-webkit-details-marker {
      display: none;
    }
    small {
      display: block;
    }
    .amount {
      text-align: right;
    }
    .amount small {
      color: var(--color-accent-soft);
    }
    .amount .all-paid {
      color: var(--color-good-ink);
    }
    svg {
      width: 20px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.5;
      stroke-linecap: round;
      transition: transform 0.2s;
    }
    [open] svg {
      transform: rotate(180deg);
    }
    .orders {
      display: grid;
      gap: 8px;
      padding: 0 8px 8px;
    }
  `,
})
export class EmailGroupCard {
  readonly group = input.required<EmailGroup>();
  readonly startsOpen = input(false);
  /** Cancelled orders do not count, as in the totals at the top of the page. */
  protected readonly totals = computed(() => summariseOrders(this.group().orders));
}
