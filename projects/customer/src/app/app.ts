import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Order } from '@core';
import { Tab, TabBar, TopBanners } from '@ui';
import { ItemsPage } from './items-page';
import { MyOrderPage } from './my-order-page';
import { OrderDraft } from './order-draft';
import { PastOrders } from './past-orders';
import { PastOrdersPage } from './past-orders-page';
import { SummaryPage } from './summary-page';

type TabId = 'items' | 'my-order' | 'past-orders';
type Page = TabId | 'summary';

@Component({
  selector: 'app-root',
  imports: [ItemsPage, MyOrderPage, PastOrdersPage, SummaryPage, TabBar, TopBanners],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-top-banners />
    <main>
      @switch (page()) {
        @case ('items') {
          <app-items-page (viewOrder)="open('my-order')" />
        }
        @case ('my-order') {
          <app-my-order-page (addItems)="open('items')" (checkSummary)="open('summary')" />
        }
        @case ('summary') {
          <app-summary-page (edit)="open('my-order')" (confirmed)="finish($event)" />
        }
        @case ('past-orders') {
          <app-past-orders-page [justConfirmed]="justConfirmed()" />
        }
      }
    </main>
    <ui-tab-bar [tabs]="tabs()" [selected]="selectedTab()" (selectedChange)="open($event)" />
  `,
})
export class App {
  private readonly draft = inject(OrderDraft);
  private readonly pastOrders = inject(PastOrders);

  protected readonly page = signal<Page>('items');
  protected readonly justConfirmed = signal('');
  protected readonly selectedTab = computed<TabId>(() => {
    const page = this.page();
    return page === 'summary' ? 'my-order' : page;
  });
  protected readonly tabs = computed<Tab<TabId>[]>(() => [
    { id: 'items', label: 'Items', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
    {
      id: 'my-order',
      label: 'My order',
      icon: 'M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1',
      badge: this.draft.itemCount(),
    },
    { id: 'past-orders', label: 'Past orders', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
  ]);

  protected open(page: Page): void {
    this.justConfirmed.set('');
    this.page.set(page);
    window.scrollTo({ top: 0 });
  }

  protected finish(order: Order): void {
    this.pastOrders.add(order);
    this.draft.clearItems();
    this.open('past-orders');
    this.justConfirmed.set(order.number);
  }
}
