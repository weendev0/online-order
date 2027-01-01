import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import {
  CustomerDetails,
  FulfilmentMethod,
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PHONE_LENGTH,
  MAX_QUANTITY,
  MAX_TEXT_LENGTH,
  OrderItem,
  Shop,
  findSetContents,
  isOrderingOpen,
  isValidEmail,
  isValidPhone,
  priceItems,
} from '@core';
import { Backend, readSavedValue, saveValue, toMessage } from '@ui';

const CART_KEY = 'online-order-cart';
const CUSTOMER_KEY = 'online-order-customer';
const CATALOG_KEY = 'online-order-catalog';

/** The order being made: the items for sale, the chosen quantities and the customer's details. */
@Injectable({ providedIn: 'root' })
export class OrderDraft {
  private readonly backend = inject(Backend);
  private readonly quantities = signal<Record<string, number>>(readSavedCart());

  /** Starts with the copy from the last visit, so the app opens at once. */
  readonly catalog = signal<Shop | null>(readSavedValue<Shop | null>(CATALOG_KEY, null));
  readonly catalogError = signal('');
  readonly setContents = computed(() => findSetContents(this.catalog()?.products ?? []));
  /** The copy from an earlier app version has no date yet. */
  readonly lastOrderDate = computed(() => this.catalog()?.lastOrderDate ?? '');
  readonly isClosed = computed(() => !isOrderingOpen(this.lastOrderDate(), new Date()));

  /** Follows the catalogue's order, so rows never jump while quantities change. */
  readonly items = computed<OrderItem[]>(() =>
    (this.catalog()?.products ?? [])
      .map((product) => ({ productId: product.id, quantity: this.quantityOf(product.id) }))
      .filter((item) => item.quantity > 0),
  );
  readonly itemCount = computed(() => this.items().reduce((count, item) => count + item.quantity, 0));
  readonly pricing = computed(() => {
    const catalog = this.catalog();
    return catalog && this.items().length > 0 ? priceItems(this.items(), catalog) : null;
  });

  readonly customerForm = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(MAX_NAME_LENGTH)]],
    phone: [
      '',
      [
        Validators.maxLength(MAX_PHONE_LENGTH),
        (control: { value: string }) => (isValidPhone(control.value.trim()) ? null : { phone: true }),
      ],
    ],
    email: [
      '',
      [
        Validators.maxLength(MAX_EMAIL_LENGTH),
        (control: { value: string }) => (isValidEmail(control.value.trim()) ? null : { email: true }),
      ],
    ],
    fulfilment: ['Pickup' as FulfilmentMethod],
    address: ['', Validators.maxLength(MAX_TEXT_LENGTH)],
    notes: ['', Validators.maxLength(MAX_TEXT_LENGTH)],
  });

  constructor() {
    effect(() => saveValue(CART_KEY, this.quantities()));
    this.keepCustomerDetails();
    void this.loadCatalog();
  }

  /** Typed details survive a reload, so updating the app never makes the customer start again. */
  private keepCustomerDetails(): void {
    this.customerForm.patchValue(readSavedValue<Partial<CustomerDetails>>(CUSTOMER_KEY, {}));
    this.customerForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => saveValue(CUSTOMER_KEY, this.customer()));
  }

  async loadCatalog(): Promise<void> {
    this.catalogError.set('');
    try {
      const catalog = await this.backend.send('getCatalog', {});
      this.catalog.set(catalog);
      saveValue(CATALOG_KEY, catalog);
    } catch (error) {
      this.catalogError.set(toMessage(error));
    }
  }

  quantityOf(productId: string): number {
    return this.quantities()[productId] ?? 0;
  }

  setQuantity(productId: string, quantity: number): void {
    this.quantities.update((quantities) => ({ ...quantities, [productId]: quantity }));
  }

  customer(): CustomerDetails {
    return this.customerForm.getRawValue();
  }

  /** Name, phone and email stay filled in, which helps when ordering again. */
  clearItems(): void {
    this.quantities.set({});
    this.customerForm.controls.notes.reset();
  }
}

function readSavedCart(): Record<string, number> {
  const isValid = ([, quantity]: [string, number]) =>
    Number.isInteger(quantity) && quantity > 0 && quantity <= MAX_QUANTITY;
  return Object.fromEntries(Object.entries(readSavedValue<Record<string, number>>(CART_KEY, {}) ?? {}).filter(isValid));
}
