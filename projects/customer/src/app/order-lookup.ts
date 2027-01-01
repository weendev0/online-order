import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { MAX_PHONE_LENGTH, OrderReceipt, isValidPhone } from '@core';
import { Backend, toMessage } from '@ui';
import { OrderDraft } from './order-draft';

export interface FoundOrders {
  readonly phone: string;
  readonly orders: readonly OrderReceipt[];
}

/** Asks for a phone number and finds the orders made with it, on any phone. */
@Component({
  selector: 'app-order-lookup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="form" (submit)="$event.preventDefault(); find(phone.value)">
      <label class="field">
        Find orders by phone number
        <input
          #phone
          type="tel"
          name="phone"
          autocomplete="tel"
          placeholder="012-345 6789"
          [attr.maxlength]="maxLength"
          [value]="savedPhone"
        />
        @if (error()) {
          <small class="field-error" role="alert">{{ error() }}</small>
        }
      </label>
      <button type="submit" class="button" [disabled]="isSearching()">
        {{ isSearching() ? 'Finding orders…' : 'Find orders' }}
      </button>
    </form>
  `,
})
export class OrderLookup {
  readonly found = output<FoundOrders>();

  private readonly backend = inject(Backend);
  protected readonly maxLength = MAX_PHONE_LENGTH;
  protected readonly savedPhone = inject(OrderDraft).customer().phone;
  protected readonly isSearching = signal(false);
  protected readonly error = signal('');

  protected async find(typedPhone: string): Promise<void> {
    if (this.isSearching()) return;

    const phone = typedPhone.trim();
    if (!isValidPhone(phone)) {
      this.error.set('Please enter a valid phone number.');
      return;
    }

    this.error.set('');
    this.isSearching.set(true);
    try {
      this.found.emit({ phone, orders: await this.backend.send('findOrders', { phone }) });
    } catch (error) {
      this.error.set(toMessage(error));
    } finally {
      this.isSearching.set(false);
    }
  }
}
