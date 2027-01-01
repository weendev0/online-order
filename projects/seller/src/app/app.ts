import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, inject, signal } from '@angular/core';
import { Order } from '@core';
import { Tab, TabBar, TopBanners } from '@ui';
import { EditOrderPage } from './edit-order-page';
import { LoginPage } from './login-page';
import { MorePage } from './more-page';
import { OrdersPage } from './orders-page';
import { PreparePage } from './prepare-page';
import { SellerStore } from './seller-store';

type TabId = 'orders' | 'prepare' | 'more';

const REFRESH_INTERVAL_MS = 60_000;

@Component({
  selector: 'app-root',
  imports: [EditOrderPage, LoginPage, MorePage, OrdersPage, PreparePage, TabBar, TopBanners],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-top-banners />
    <main>
      @if (!store.isLoggedIn()) {
        <app-login-page />
      } @else if (editedOrder(); as order) {
        <app-edit-order-page [order]="order" (closed)="edit(null)" />
      } @else {
        @switch (tab()) {
          @case ('orders') {
            <app-orders-page (edit)="edit($event)" />
          }
          @case ('prepare') {
            <app-prepare-page />
          }
          @case ('more') {
            <app-more-page />
          }
        }
        <ui-tab-bar [tabs]="tabs" [(selected)]="tab" />
      }
    </main>
  `,
})
export class App {
  protected readonly store = inject(SellerStore);
  protected readonly tab = signal<TabId>('orders');
  protected readonly editedOrder = signal<Order | null>(null);
  protected readonly tabs: readonly Tab<TabId>[] = [
    { id: 'orders', label: 'Orders', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
    { id: 'prepare', label: 'To prepare', icon: 'M4 6l2 2 3-3M4 13l2 2 3-3M12 7h8M12 14h8M5 20h15' },
    { id: 'more', label: 'More', icon: 'M5 12h.01M12 12h.01M19 12h.01' },
  ];

  constructor() {
    const document = inject(DOCUMENT);
    const refresh = () => {
      if (document.visibilityState === 'visible' && !this.editedOrder()) void this.store.load();
    };
    refresh();

    const timer = setInterval(refresh, REFRESH_INTERVAL_MS);
    document.addEventListener('visibilitychange', refresh);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    });
  }

  protected edit(order: Order | null): void {
    this.editedOrder.set(order);
    window.scrollTo({ top: 0 });
  }
}
