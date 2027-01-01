import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LastOrderDate } from './last-order-date';
import { OrderAlertsSettings } from './order-alerts-settings';
import { SellerStore } from './seller-store';

@Component({
  selector: 'app-more-page',
  imports: [LastOrderDate, OrderAlertsSettings],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="screen">
      <h1>More</h1>
      <app-last-order-date class="card form" />
      @if (store.orderAlerts()) {
        <app-order-alerts-settings class="card form" />
      }
      <section class="card form">
        <h2>Excel</h2>
        @if (store.excelUrl(); as url) {
          <p>
            Downloads all orders, items and quantities to prepare. Google may ask you to sign in with the account that
            owns the sheet.
          </p>
          <a class="button" [href]="url" target="_blank" rel="noopener">Download Excel</a>
        } @else {
          <p>The Excel download works after Google Sheets is connected.</p>
        }
      </section>
      <button type="button" class="button quiet" (click)="store.logOut()">Log out</button>
    </div>
  `,
})
export class MorePage {
  protected readonly store = inject(SellerStore);
}
