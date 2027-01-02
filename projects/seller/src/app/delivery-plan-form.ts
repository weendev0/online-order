import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { DeliveryPlan, MAX_TEXT_LENGTH, NO_DELIVERY_PLAN, Order } from '@core';
import { SellerStore } from './seller-store';

/** Sets the delivery date and remark of one order, or of several orders at once. Lists them when they differ. */
@Component({
  selector: 'app-delivery-plan-form',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isMixed() && !isReplacing()) {
      <ul>
        @for (order of orders(); track order.number) {
          <li>
            <span class="muted">{{ order.number }} · {{ order.customer.fulfilment }}</span>
            <strong>{{ (order.delivery.date | date: 'EEE, d MMM yyyy') || 'No date yet' }}</strong>
            @if (order.delivery.remark; as remark) {
              <span class="user-text">{{ remark }}</span>
            }
          </li>
        }
      </ul>
      <button type="button" class="button quiet" (click)="isReplacing.set(true)">Set one date for all</button>
    } @else {
      <form (submit)="$event.preventDefault(); save()">
        <label class="field">
          {{ isPickupOnly() ? 'Pickup date' : 'Delivery date' }}
          <input #date type="date" [value]="plan().date" (input)="change({ date: date.value })" />
        </label>
        <label class="field">
          <span>Remark <small>(only sellers see this)</small></span>
          <textarea
            #remark
            rows="2"
            [attr.maxlength]="maxLength"
            [value]="plan().remark"
            (input)="change({ remark: remark.value })"
          ></textarea>
        </label>
        @if (isMixed()) {
          <p>Saving replaces the date and remark of all {{ orders().length }} orders.</p>
        }
        <button type="submit" class="button quiet" [disabled]="store.isBusy() || !canSave()">
          {{ isSaving() ? 'Saving…' : orders().length === 1 ? 'Save' : 'Save for ' + orders().length + ' orders' }}
        </button>
        @if (isMixed()) {
          <button type="button" class="button quiet" [disabled]="isSaving()" (click)="cancel()">Cancel</button>
        }
        <p role="status">
          @if (result() === 'saved' && !canSave()) {
            <span class="saved">✓ Saved</span>
          } @else if (result() === 'failed') {
            <span class="failed">{{ store.error() || 'It was not saved. Please try again.' }}</span>
          }
        </p>
      </form>
    }
  `,
  styles: `
    :host,
    form,
    ul {
      display: grid;
      gap: 10px;
    }
    li {
      display: grid;
      padding: 10px 14px;
      border-radius: 14px;
      background: var(--color-surface);
    }
    [role='status'] {
      font-weight: 600;
    }
    .saved {
      color: var(--color-good-ink);
    }
    .failed {
      color: var(--color-accent-text);
    }
  `,
})
export class DeliveryPlanForm {
  readonly orders = input.required<readonly Order[]>();
  protected readonly store = inject(SellerStore);
  protected readonly maxLength = MAX_TEXT_LENGTH;
  protected readonly isSaving = signal(false);
  /** True after choosing to give different orders one plan. */
  protected readonly isReplacing = signal(false);
  protected readonly result = signal<'' | 'saved' | 'failed'>('');

  private readonly savedPlans = computed(() => this.orders().map((order) => order.delivery));
  protected readonly isMixed = computed(() => this.savedPlans().some((plan) => !isSame(plan, this.savedPlans()[0])));
  private readonly savedPlan = computed(
    () => (this.isMixed() ? NO_DELIVERY_PLAN : (this.savedPlans()[0] ?? NO_DELIVERY_PLAN)),
    { equal: isSame },
  );
  /** What is typed now. Starts again from the saved plan only when that changes, so a refresh keeps the typing. */
  protected readonly plan = linkedSignal<DeliveryPlan>(() => this.savedPlan());
  protected readonly canSave = computed(() => this.isMixed() || !isSame(this.plan(), this.savedPlan()));
  protected readonly isPickupOnly = computed(() =>
    this.orders().every((order) => order.customer.fulfilment === 'Pickup'),
  );

  protected change(change: Partial<DeliveryPlan>): void {
    this.result.set('');
    this.plan.update((plan) => ({ ...plan, ...change }));
  }

  protected cancel(): void {
    this.change(this.savedPlan());
    this.isReplacing.set(false);
  }

  protected async save(): Promise<void> {
    this.isSaving.set(true);
    this.change({ remark: this.plan().remark.trim() });
    const isSaved = await this.store.planDelivery(this.orders(), this.plan());
    this.isSaving.set(false);
    this.result.set(isSaved ? 'saved' : 'failed');
    if (isSaved) this.isReplacing.set(false);
  }
}

function isSame(a: DeliveryPlan, b: DeliveryPlan): boolean {
  return a.date === b.date && a.remark === b.remark;
}
