import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { Product } from '@core';
import { QuantityStepper, RinggitPipe } from '@ui';
import { GiftTray } from './gift-tray';
import { OrderDraft } from './order-draft';
import { ProductSheet } from './product-sheet';
import { PromoMeter } from './promo-meter';

const ALL = 'All';

@Component({
  selector: 'app-items-page',
  imports: [DatePipe, GiftTray, ProductSheet, PromoMeter, QuantityStepper, RinggitPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>New Year Orders <span lang="zh">新年订购</span></h1>
      @if (draft.lastOrderDate(); as date) {
        <p class="deadline">Order by {{ date | date: 'd MMMM yyyy' }}</p>
      }
      <app-gift-tray (openProduct)="openedProduct.set($event)" (viewOrder)="viewOrder.emit()" />
    </header>

    <div #shelf class="shelf" [class.with-total]="draft.pricing()">
      @if (draft.catalogError(); as message) {
        <p class="error" role="alert">{{ message }}</p>
        <button type="button" class="button quiet" (click)="draft.loadCatalog()">Try again</button>
      } @else if (!draft.catalog()) {
        <p>Loading items…</p>
      }

      <div class="categories" role="group" aria-label="Show items">
        @for (name of categories(); track name) {
          <button type="button" [attr.aria-pressed]="name === category()" (click)="show(name, shelf)">
            {{ name }}
          </button>
        }
      </div>
      @if (showsPromotion()) {
        <app-promo-meter />
      }

      <ul>
        @for (product of products(); track product.id) {
          <li [class.picked]="draft.quantityOf(product.id) > 0">
            <button type="button" class="open" (click)="openedProduct.set(product)">
              @if (product.imageUrl) {
                <img [src]="product.imageUrl" alt="" width="640" height="480" loading="lazy" />
              } @else {
                <span class="no-photo" aria-hidden="true">{{ product.chineseName || product.name }}</span>
              }
              <strong>{{ product.name }}</strong>
              @if (product.isPromoEligible) {
                <span class="pill">Promo</span>
              }
            </button>
            <div class="buy">
              <p class="number">
                {{ product.price | ringgit }}<small class="muted">per {{ product.unit }}</small>
              </p>
              <ui-quantity-stepper
                [label]="product.name"
                [quantity]="draft.quantityOf(product.id)"
                (quantityChange)="draft.setQuantity(product.id, $event)"
              />
            </div>
          </li>
        }
      </ul>
    </div>

    @if (draft.pricing(); as pricing) {
      <button type="button" class="button total" (click)="viewOrder.emit()">
        <span>View my order</span><span class="number">{{ pricing.total | ringgit }}</span>
      </button>
    }
    @if (openedProduct(); as product) {
      <app-product-sheet [product]="product" (closed)="openedProduct.set(null)" />
    }
  `,
  styles: `
    :host {
      display: block;
      background: var(--color-accent);
    }
    header {
      display: grid;
      gap: 16px;
      padding: calc(env(safe-area-inset-top) + 18px) 16px 26px;
      color: var(--color-on-accent);
      text-align: center;
    }
    h1 {
      font-size: 22px;
    }
    h1 span {
      font-weight: 500;
    }
    .deadline {
      margin-top: -8px;
      color: var(--color-gold);
      font-weight: 700;
    }
    .shelf {
      display: grid;
      gap: 16px;
      min-height: 60dvh;
      padding: 0 16px calc(env(safe-area-inset-bottom) + 96px);
      border-radius: 28px 28px 0 0;
      background: var(--color-background);
    }
    .shelf > * {
      width: 100%;
      max-width: 900px;
      min-width: 0;
      margin-inline: auto;
    }
    .with-total {
      padding-bottom: calc(env(safe-area-inset-bottom) + 160px);
    }
    .error {
      margin-top: 20px;
    }
    .categories {
      position: sticky;
      z-index: 5;
      top: 0;
      display: flex;
      gap: 8px;
      margin-bottom: -4px;
      padding: calc(env(safe-area-inset-top) + 14px) 0 10px;
      overflow-x: auto;
      background: var(--color-background);
      border-radius: 20px 20px 0 0;

      scrollbar-width: none;
    }
    .categories button {
      flex: none;
      min-height: 44px;
      padding: 0 16px;
      border: 0;
      border-radius: 999px;
      background: var(--color-muted-dim);
      color: var(--color-muted-ink);
      font-weight: 600;
      transition: background 0.2s;
    }
    .categories button[aria-pressed='true'] {
      background: var(--color-text-primary);
      color: #fff;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(160px, 46%), 1fr));
      gap: 20px 12px;
    }
    li {
      display: grid;
      grid-template-rows: 1fr auto;
      gap: 8px;
      min-width: 0;
      animation: appear 0.3s backwards;
    }
    .open {
      position: relative;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      align-content: start;
      padding: 0;
      border: 0;
      background: none;
      text-align: left;
      line-height: 1.3;
      cursor: pointer;
    }
    img,
    .no-photo {
      width: 100%;
      height: auto;
      aspect-ratio: 1;
      margin-bottom: 8px;
      border-radius: 20px;
      object-fit: cover;
      transition: transform 0.2s;
    }
    .open:active img,
    .open:active .no-photo {
      transform: scale(0.95);
    }
    .picked img,
    .picked .no-photo {
      outline: 3px solid var(--color-gold);
      outline-offset: 2px;
    }
    .no-photo {
      display: grid;
      place-items: center;
      padding: 16px;
      background: var(--color-accent-dim);
      color: var(--color-accent-soft);
      font-size: 20px;
      font-weight: 700;
      text-align: center;
    }
    .pill {
      position: absolute;
      top: 10px;
      left: 10px;
      background: var(--color-gold);
      color: var(--color-text-primary);
    }
    .buy {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      min-height: 44px;
    }
    .buy p {
      font-weight: 700;
      line-height: 1.2;
    }
    small {
      display: block;
      font-weight: 400;
    }
    .total {
      position: fixed;
      z-index: 9;
      inset: auto 0 calc(env(safe-area-inset-bottom) + 72px);
      width: min(560px, calc(100% - 32px));
      margin: 0 auto;
      padding-inline: 24px;
      justify-content: space-between;
      box-shadow: 0 8px 24px rgb(60 4 8 / 35%);
      animation: appear 0.3s;
    }
    @keyframes appear {
      from {
        opacity: 0;
        transform: translateY(14px);
      }
    }
  `,
})
export class ItemsPage {
  readonly viewOrder = output();
  protected readonly draft = inject(OrderDraft);
  protected readonly category = signal(ALL);
  protected readonly openedProduct = signal<Product | null>(null);

  protected readonly categories = computed(() => {
    const products = this.draft.catalog()?.products ?? [];
    return products.length > 0 ? [ALL, ...new Set(products.map((product) => product.category))] : [];
  });
  protected readonly products = computed(() =>
    (this.draft.catalog()?.products ?? []).filter(
      (product) => this.category() === ALL || product.category === this.category(),
    ),
  );
  protected readonly showsPromotion = computed(
    () => this.category() !== ALL && this.products().some((product) => product.isPromoEligible),
  );

  /** Shows a category from its first item, also when the customer had scrolled far down. */
  protected show(category: string, shelf: HTMLElement): void {
    this.category.set(category);
    if (shelf.getBoundingClientRect().top < 0) shelf.scrollIntoView();
  }
}
