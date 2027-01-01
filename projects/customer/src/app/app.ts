import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { PlacedOrder } from '@core';
import { Tab, TabBar, TopBanners } from '@ui';
import { ClosedPage } from './closed-page';
import { ConfirmedPage } from './confirmed-page';
import { ItemsPage } from './items-page';
import { MyOrderPage } from './my-order-page';
import { OrderDraft } from './order-draft';
import { SummaryPage } from './summary-page';

type TabId = 'items' | 'my-order';
type Page = TabId | 'summary' | 'confirmed';

@Component({
  selector: 'app-root',
  imports: [ClosedPage, ConfirmedPage, ItemsPage, MyOrderPage, SummaryPage, TabBar, TopBanners],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-top-banners />
    <main>
      @if (page() === 'confirmed' && confirmedOrder(); as order) {
        <app-confirmed-page [order]="order" (orderAgain)="open('items')" />
      } @else if (draft.isClosed()) {
        <app-closed-page [lastOrderDate]="draft.lastOrderDate()" />
      } @else {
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
        }
      }
    </main>
    @if (!draft.isClosed()) {
      <ui-tab-bar [tabs]="tabs()" [selected]="selectedTab()" (selectedChange)="open($event)" />
    }
  `,
})
export class App {
  protected readonly draft = inject(OrderDraft);

  protected readonly page = signal<Page>('items');
  protected readonly confirmedOrder = signal<PlacedOrder | null>(null);
  protected readonly selectedTab = computed<TabId>(() => (this.page() === 'items' ? 'items' : 'my-order'));
  protected readonly tabs = computed<Tab<TabId>[]>(() => [
    { id: 'items', label: 'Items', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
    {
      id: 'my-order',
      label: 'My order',
      icon: 'M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1',
      badge: this.draft.itemCount(),
    },
  ]);

  protected open(page: Page): void {
    this.page.set(page);
    window.scrollTo({ top: 0 });
  }

  protected finish(order: PlacedOrder): void {
    this.draft.clearItems();
    this.confirmedOrder.set(order);
    this.open('confirmed');
  }
}
