import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { ORDER_STATUSES, Order, OrderStatus, groupByEmail, matchesSearch } from '@core';
import { RinggitPipe, readSavedValue, saveValue } from '@ui';
import { EmailGroupCard } from './email-group-card';
import { OrderCard } from './order-card';
import { SellerStore } from './seller-store';

const GROUPED_KEY = 'online-order-grouped-by-email';

@Component({
  selector: 'app-orders-page',
  imports: [EmailGroupCard, NgTemplateOutlet, OrderCard, RinggitPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="screen">
      <header>
        <div class="title">
          <h1>{{ store.summary().totalSales | ringgit }}</h1>
          <button type="button" [disabled]="store.isBusy()" (click)="store.load()">
            {{ store.isBusy() ? 'Updating…' : 'Refresh' }}
          </button>
        </div>
        <p>{{ store.summary().orderCount }} orders · {{ paidAmount() | ringgit }} paid</p>
        <div class="bar" role="img" [attr.aria-label]="paidPercent() + '% paid'">
          <i [style.width.%]="paidPercent()"></i>
        </div>
      </header>
      @if (store.error(); as message) {
        <p class="error" role="alert">{{ message }}</p>
      }

      <div class="statuses" role="group" aria-label="Show orders by status">
        @for (tab of statusTabs(); track tab.status) {
          <button
            type="button"
            [attr.aria-pressed]="tab.status === selectedStatus()"
            (click)="selectedStatus.set(tab.status)"
          >
            <b class="number">{{ tab.count }}</b>{{ tab.status }}
          </button>
        }
      </div>
      <label class="field"
        ><input
          #search
          type="search"
          placeholder="Find by email, phone, name or order no."
          aria-label="Search orders"
          (input)="searchText.set(search.value)"
      /></label>

      <label class="group-switch">
        <input
          #grouping
          type="checkbox"
          [checked]="isGroupedByEmail()"
          (change)="setGroupedByEmail(grouping.checked)"
        />
        Group by email
      </label>

      @if (visibleOrders().length === 0) {
        <p>{{ emptyMessage() }}</p>
      } @else if (isGroupedByEmail()) {
        @for (group of emailGroups(); track group.email) {
          <app-email-group-card [group]="group" [setContents]="store.setContents()">
            <ng-container [ngTemplateOutlet]="orderList" [ngTemplateOutletContext]="{ $implicit: group.orders }" />
          </app-email-group-card>
        }
      } @else {
        <ng-container [ngTemplateOutlet]="orderList" [ngTemplateOutletContext]="{ $implicit: visibleOrders() }" />
      }

      <ng-template #orderList let-orders>
        @for (order of orders; track order.number) {
          <app-order-card
            class="card"
            [order]="order"
            [setContents]="store.setContents()"
            [disabled]="store.isBusy()"
            [isSavingPayment]="store.savingPaymentOf() === order.number"
            (statusChange)="store.update(order, { status: $event })"
            (paidChange)="store.setPaid(order, $event)"
            (edit)="edit.emit(order)"
          />
        }
      </ng-template>
    </div>
  `,
  styles: `
    header {
      padding: 20px;
      border-radius: 24px;
      background: var(--color-accent);
      color: var(--color-on-accent);
    }
    .title {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    h1 {
      font-size: 34px;
    }
    header button {
      min-height: 44px;
      padding: 0 16px;
      border: 0;
      border-radius: 999px;
      background: var(--color-accent-deep);
      font-weight: 600;
    }
    .bar {
      height: 10px;
      margin-top: 12px;
      border-radius: 999px;
      background: var(--color-accent-deep);
      overflow: hidden;
    }
    .bar i {
      display: block;
      height: 100%;
      border-radius: 999px;
      background: var(--color-gold);
      transition: width 0.5s;
    }
    .group-switch {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      font-weight: 600;
      cursor: pointer;
    }
    .group-switch input {
      width: 24px;
      height: 24px;
      accent-color: var(--color-accent);
    }
    .statuses {
      display: flex;
      gap: 8px;
      margin: 0 -16px;
      padding: 0 16px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .statuses button {
      flex: 1 0 92px;
      display: grid;
      justify-items: start;
      padding: 10px 12px;
      border: 0;
      border-radius: 16px;
      background: var(--color-muted-dim);
      color: var(--color-muted-ink);
      font-size: 14px;
      font-weight: 600;
      transition: background 0.2s;
    }
    .statuses b {
      font-size: 24px;
      line-height: 1.1;
    }
    .statuses [aria-pressed='true'] {
      background: var(--color-gold);
      color: var(--color-text-primary);
    }
  `,
})
export class OrdersPage {
  readonly edit = output<Order>();
  protected readonly store = inject(SellerStore);
  protected readonly searchText = signal('');
  protected readonly selectedStatus = signal<OrderStatus>('New');
  protected readonly isGroupedByEmail = signal(readSavedValue(GROUPED_KEY, false));

  protected readonly paidAmount = computed(() => this.store.summary().totalSales - this.store.summary().unpaidAmount);
  protected readonly paidPercent = computed(() => {
    const { totalSales } = this.store.summary();
    return totalSales > 0 ? Math.round((this.paidAmount() / totalSales) * 100) : 0;
  });
  protected readonly statusTabs = computed(() =>
    ORDER_STATUSES.map((status) => ({
      status,
      count: (this.store.orders() ?? []).filter((order) => order.status === status).length,
    })),
  );

  /** A search looks through every status, so an order is always found. */
  protected readonly visibleOrders = computed(() => {
    const text = this.searchText().trim();
    return (this.store.orders() ?? []).filter((order) =>
      text ? matchesSearch(order, text) : order.status === this.selectedStatus(),
    );
  });
  protected readonly emailGroups = computed(() => groupByEmail(this.visibleOrders()));
  protected readonly emptyMessage = computed(() => {
    if (!this.store.orders()) return this.store.isBusy() ? 'Loading orders…' : 'Orders are not loaded yet.';
    return this.searchText().trim()
      ? 'No orders match your search.'
      : `No ${this.selectedStatus().toLowerCase()} orders.`;
  });

  /** Remembers the choice for the next visit. */
  protected setGroupedByEmail(isGrouped: boolean): void {
    this.isGroupedByEmail.set(isGrouped);
    saveValue(GROUPED_KEY, isGrouped);
  }
}
