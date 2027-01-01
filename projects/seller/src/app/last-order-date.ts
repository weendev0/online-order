import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { isOrderingOpen } from '@core';
import { SellerStore } from './seller-store';

/** Lets the seller choose the last day customers can order. */
@Component({
  selector: 'app-last-order-date',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>Last order date</h2>
    <p role="status">
      @if (!store.lastOrderDate()) {
        Customers can order at any time.
      } @else if (isOpen()) {
        Customers can order until the end of <strong>{{ store.lastOrderDate() | date: 'd MMMM yyyy' }}</strong>.
      } @else {
        <strong>Orders are closed.</strong> The last day was {{ store.lastOrderDate() | date: 'd MMMM yyyy' }}.
      }
    </p>
    <label class="field">
      Choose a date
      <input #date type="date" [value]="store.lastOrderDate()" (input)="chosenDate.set(date.value)" />
      <small>After this day, customers see a message that orders are closed. You can still edit orders.</small>
    </label>
    @if (store.error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
    <button type="button" class="button" [disabled]="!chosenDate() || store.isBusy()" (click)="save(chosenDate())">
      {{ store.isBusy() ? 'Saving…' : 'Save date' }}
    </button>
    @if (store.lastOrderDate()) {
      <button type="button" class="button quiet" [disabled]="store.isBusy()" (click)="save('')">
        Remove date and keep orders open
      </button>
    }
  `,
})
export class LastOrderDate {
  protected readonly store = inject(SellerStore);
  protected readonly chosenDate = signal('');
  protected readonly isOpen = computed(() => isOrderingOpen(this.store.lastOrderDate(), new Date()));

  protected async save(date: string): Promise<void> {
    if (await this.store.setLastOrderDate(date)) this.chosenDate.set('');
  }
}
