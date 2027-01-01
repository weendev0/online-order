import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { PlacedOrder } from '@core';
import { Backend, toMessage } from '@ui';
import { createRequestId } from './create-request-id';
import { OrderDetails } from './order-details';
import { OrderDraft } from './order-draft';

@Component({
  selector: 'app-summary-page',
  imports: [OrderDetails],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="screen">
      <header>
        <h1>Check your order</h1>
        <p>It is not sent yet. After you confirm, please contact us for any change.</p>
      </header>
      @if (draft.pricing(); as pricing) {
        <app-order-details class="card" [pricing]="pricing" [customer]="draft.customer()" />
      }
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }
      <div class="actions">
        <button type="button" class="button" [disabled]="isSending() || !draft.pricing()" (click)="confirm()">
          {{ isSending() ? 'Sending your order…' : 'Confirm order' }}
        </button>
        <button type="button" class="button quiet" [disabled]="isSending()" (click)="edit.emit()">Edit order</button>
      </div>
    </div>
  `,
  styles: `
    header,
    .actions {
      display: grid;
      gap: 10px;
    }
  `,
})
export class SummaryPage {
  readonly edit = output();
  readonly confirmed = output<PlacedOrder>();

  private readonly backend = inject(Backend);
  // One id per visit to this page: trying again is safe, and a changed order gets a new id.
  private readonly requestId = createRequestId();

  protected readonly draft = inject(OrderDraft);
  protected readonly isSending = signal(false);
  protected readonly error = signal('');

  protected async confirm(): Promise<void> {
    const pricing = this.draft.pricing();
    if (!pricing || this.isSending()) return;

    this.error.set('');
    this.isSending.set(true);
    try {
      const order = await this.backend.send('placeOrder', {
        requestId: this.requestId,
        customer: this.draft.customer(),
        items: this.draft.items(),
        expectedTotal: pricing.total,
      });
      this.confirmed.emit(order);
    } catch (error) {
      this.error.set(toMessage(error));
    } finally {
      this.isSending.set(false);
    }
  }
}
