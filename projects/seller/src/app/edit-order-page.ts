import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Order, OrderItem } from '@core';
import { QuantityStepper } from '@ui';
import { SellerStore } from './seller-store';

interface EditableItem extends OrderItem {
  readonly name: string;
}

@Component({
  selector: 'app-edit-order-page',
  imports: [QuantityStepper, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="screen" [formGroup]="form" (ngSubmit)="save()">
      <h1>Edit {{ order().number }}</h1>
      <section class="card form">
        <ul>
          @for (item of items(); track item.productId) {
            <li>
              <h3>{{ item.name }}</h3>
              <ui-quantity-stepper
                [label]="item.name"
                [quantity]="item.quantity"
                (quantityChange)="setQuantity(item.productId, $event)"
              />
            </li>
          } @empty {
            <li>Add at least one item. To cancel the order, change its status instead.</li>
          }
        </ul>
        <label class="field">
          Add an item
          <select #picker (change)="add(picker.value); picker.value = ''">
            <option value="">Choose an item</option>
            @for (product of availableProducts(); track product.id) {
              <option [value]="product.id">{{ product.name }}</option>
            }
          </select>
        </label>
      </section>
      <section class="card form">
        <label class="field">Name <input formControlName="name" maxlength="100" /></label>
        <label class="field">Phone number <input formControlName="phone" type="tel" maxlength="20" /></label>
        <label class="field"
          ><span>Email <small>(optional)</small></span
          ><input formControlName="email" type="email" maxlength="254"
        /></label>
        <label class="field"
          >Method
          <select formControlName="fulfilment">
            <option>Pickup</option>
            <option>Delivery</option>
          </select></label
        >
        @if (form.controls.fulfilment.value === 'Delivery') {
          <label class="field"
            ><span>Address <small>(optional)</small></span
            ><textarea formControlName="address" rows="3" maxlength="300"></textarea>
          </label>
        }
        <label class="field"
          ><span>Notes <small>(optional)</small></span
          ><textarea formControlName="notes" rows="2" maxlength="300"></textarea>
        </label>
      </section>
      @if (store.error(); as message) {
        <p class="error" role="alert">{{ message }}</p>
      }
      <p class="muted">The total and promo are worked out again when you save.</p>
      <button type="submit" class="button" [disabled]="items().length === 0 || store.isBusy()">
        {{ store.isBusy() ? 'Saving…' : 'Save changes' }}
      </button>
      <button type="button" class="button quiet" (click)="closed.emit()">Go back without saving</button>
    </form>
  `,
  styles: `
    li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 0;
      border-bottom: 1px solid var(--color-border);
    }
  `,
})
export class EditOrderPage implements OnInit {
  readonly order = input.required<Order>();
  readonly closed = output();

  protected readonly store = inject(SellerStore);
  protected readonly items = signal<readonly EditableItem[]>([]);
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: '',
    phone: '',
    email: '',
    fulfilment: 'Pickup' as Order['customer']['fulfilment'],
    address: '',
    notes: '',
  });
  protected readonly availableProducts = computed(() => {
    const usedIds = new Set(this.items().map((item) => item.productId));
    return this.store.products().filter((product) => !usedIds.has(product.id));
  });

  ngOnInit(): void {
    const { customer, pricing } = this.order();
    this.form.patchValue(customer);
    this.items.set(
      pricing.lines.map(({ productId, productName, quantity }) => ({ productId, name: productName, quantity })),
    );
    void this.store.loadProducts();
  }

  protected setQuantity(productId: string, quantity: number): void {
    this.items.update((items) =>
      items
        .map((item) => (item.productId === productId ? { ...item, quantity } : item))
        .filter((item) => item.quantity > 0),
    );
  }

  protected add(productId: string): void {
    const product = this.store.products().find((candidate) => candidate.id === productId);
    if (product) this.items.update((items) => [...items, { productId, name: product.name, quantity: 1 }]);
  }

  protected async save(): Promise<void> {
    const isSaved = await this.store.update(this.order(), {
      customer: this.form.getRawValue(),
      items: this.items().map(({ productId, quantity }) => ({ productId, quantity })),
    });
    if (isSaved) this.closed.emit();
  }
}
