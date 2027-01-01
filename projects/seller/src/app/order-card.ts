import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { ORDER_STATUSES, Order, OrderStatus, SetContents } from '@core';
import { RinggitPipe, SetContentsList } from '@ui';
import { NEXT_STEPS } from './order-steps';
import { ResendReceipt } from './resend-receipt';

/** Tap to open the details. The main button moves the order to its next step. */
@Component({
  selector: 'app-order-card',
  imports: [DatePipe, ResendReceipt, RinggitPipe, SetContentsList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="heading" [attr.aria-expanded]="isOpen()" (click)="isOpen.set(!isOpen())">
      <span>
        <strong class="user-text">{{ order().customer.name }}</strong>
        <small class="muted"
          >{{ order().number }} · {{ order().customer.fulfilment }} · {{ itemCount() }}
          {{ itemCount() === 1 ? 'item' : 'items' }}</small
        >
      </span>
      <strong class="number">{{ order().pricing.total | ringgit }}</strong>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
    </button>

    @if (isOpen()) {
      <div class="details">
        <ul>
          @for (line of order().pricing.lines; track line.productId) {
            <li>
              <b class="number">{{ line.quantity }} ×</b> {{ line.productName }}
              <ui-set-contents-list [contents]="setContents().get(line.productId)" [unit]="line.unit" />
            </li>
          }
        </ul>
        <a [href]="phoneLink()">Call {{ order().customer.phone }}</a>
        @if (order().customer.email) {
          <p class="user-text">{{ order().customer.email }}</p>
        }
        @if (order().customer.fulfilment === 'Delivery') {
          <p class="user-text">{{ order().customer.address || 'No address yet' }}</p>
        }
        @if (order().delivery.date; as date) {
          <p>{{ order().customer.fulfilment }} date: {{ date | date: 'EEE, d MMM yyyy' }}</p>
        }
        @if (order().delivery.remark; as remark) {
          <p class="user-text">Remark: {{ remark }}</p>
        }
        @if (order().customer.notes) {
          <p class="user-text">Notes: {{ order().customer.notes }}</p>
        }
        <p class="muted">Ordered {{ order().createdAt | date: 'd MMM, h:mm a' }}</p>
        <div class="row">
          <label>
            Status
            <select
              #status
              [disabled]="disabled()"
              [attr.aria-label]="'Status of ' + order().number"
              (change)="changeStatus(status)"
            >
              @for (option of statuses; track option) {
                <option [value]="option" [selected]="option === order().status">{{ option }}</option>
              }
            </select>
          </label>
          <button type="button" [disabled]="disabled()" (click)="edit.emit()">Edit order</button>
        </div>
        @if (order().customer.email) {
          <app-resend-receipt [order]="order()" />
        }
      </div>
    }

    <div class="row">
      @if (nextStep(); as step) {
        <button type="button" class="next" [disabled]="disabled()" (click)="statusChange.emit(step.status)">
          {{ step.label }}
        </button>
      } @else {
        <span class="finished">{{ order().status }}</span>
      }
      <button
        type="button"
        class="paid"
        [attr.aria-pressed]="order().isPaid"
        [attr.aria-label]="(isSavingPayment() ? 'Saving payment: ' : 'Paid: ') + order().number"
        [attr.aria-busy]="isSavingPayment()"
        [disabled]="disabled()"
        (click)="paidChange.emit(!order().isPaid)"
      >
        {{ isSavingPayment() ? 'Saving…' : order().isPaid ? '✓ Paid' : 'Not paid' }}
      </button>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: 12px;
      animation: arrive 0.3s;
    }
    .heading {
      display: grid;
      grid-template-columns: 1fr auto 20px;
      gap: 10px;
      align-items: center;
      min-height: 44px;
      padding: 0;
      border: 0;
      background: none;
      text-align: left;
      font-size: 18px;
      cursor: pointer;
    }
    small {
      display: block;
    }
    svg {
      width: 20px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.5;
      stroke-linecap: round;
      transition: transform 0.2s;
    }
    [aria-expanded='true'] svg {
      transform: rotate(180deg);
    }
    .details {
      display: grid;
      gap: 8px;
      padding-top: 12px;
      border-top: 1px solid var(--color-border);
    }
    a {
      padding: 10px 0;
      color: var(--color-accent-text);
      font-weight: 600;
    }
    .row {
      display: grid;
      grid-template-columns: 1.5fr 1fr;
      gap: 8px;
      align-items: end;
    }
    .row button,
    .finished,
    select {
      width: 100%;
      min-height: 48px;
      padding: 0 12px;
      border: 0;
      border-radius: 999px;
      background: var(--color-muted-dim);
      color: var(--color-muted-ink);
      font-weight: 600;
    }
    .finished {
      display: grid;
      place-items: center;
      background: none;
    }
    .row .next {
      background: var(--color-accent);
      color: var(--color-on-accent);
    }
    .row .paid[aria-pressed='true'] {
      background: var(--color-good-dim);
      color: var(--color-good-ink);
    }
    .paid {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 8px;
      transition:
        transform 0.1s,
        background 0.2s;
    }
    .paid:active {
      transform: scale(0.94);
    }
    .row .paid[aria-busy='true'] {
      background: var(--color-gold);
      color: var(--color-text-primary);
    }
    .paid[aria-busy='true']::before {
      content: '';
      width: 16px;
      height: 16px;
      border: 3px solid currentColor;
      border-right-color: transparent;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    .paid[aria-pressed='true'][aria-busy='false'] {
      animation: pop 0.3s;
    }
    @keyframes spin {
      to {
        transform: rotate(1turn);
      }
    }
    @keyframes pop {
      50% {
        transform: scale(1.08);
      }
    }
    @keyframes arrive {
      from {
        opacity: 0;
        transform: translateX(24px);
      }
    }
  `,
})
export class OrderCard {
  readonly order = input.required<Order>();
  readonly setContents = input.required<SetContents>();
  readonly disabled = input(false);
  readonly isSavingPayment = input(false);
  readonly statusChange = output<OrderStatus>();
  readonly paidChange = output<boolean>();
  readonly edit = output();

  protected readonly statuses = ORDER_STATUSES;
  protected readonly isOpen = signal(false);
  protected readonly nextStep = computed(() => NEXT_STEPS[this.order().status]);
  protected readonly itemCount = computed(() =>
    this.order().pricing.lines.reduce((count, line) => count + line.quantity, 0),
  );
  protected readonly phoneLink = computed(() => `tel:${this.order().customer.phone.replace(/[^\d+]/g, '')}`);

  protected changeStatus(field: HTMLSelectElement): void {
    const status = field.value as OrderStatus;
    field.value = this.order().status; // Shows the new status only once it is saved.
    this.statusChange.emit(status);
  }
}
