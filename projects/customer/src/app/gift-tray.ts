import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { Product } from '@core';
import { RinggitPipe } from '@ui';
import { OrderDraft } from './order-draft';

const WELL_COUNT = 8;

/** A New Year gift tray: each chosen item drops into a well. Tap a well to change that item. */
@Component({
  selector: 'app-gift-tray',
  imports: [RinggitPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (well of wells(); track well.key) {
      <div class="well" [style.--position]="$index">
        @if (well.product; as product) {
          <button
            type="button"
            (click)="openProduct.emit(product)"
            [attr.aria-label]="'Change ' + product.name + ', ' + well.quantity + ' chosen'"
          >
            @if (product.imageUrl) {
              <img [src]="product.imageUrl" alt="" />
            } @else {
              <span lang="zh">{{ product.chineseName.slice(0, 4) || product.name.slice(0, 4) }}</span>
            }
            @for (quantity of [well.quantity]; track quantity) {
              <b>{{ quantity }}</b>
            }
          </button>
        }
      </div>
    }
    <button type="button" class="centre" [disabled]="!draft.pricing()" (click)="viewOrder.emit()">
      @if (draft.pricing(); as pricing) {
        <strong class="number">{{ pricing.total | ringgit }}</strong>
        <span>{{ hiddenCount() > 0 ? '+' + hiddenCount() + ' more kinds' : 'View order' }}</span>
      } @else {
        <span>Fill your tray</span>
      }
    </button>
  `,
  styles: `
    :host {
      --size: min(300px, 78vw);
      position: relative;
      display: block;
      width: var(--size);
      height: var(--size);
      margin: 0 auto;
      border-radius: 50%;
      background: var(--color-accent-deep);
      box-shadow:
        inset 0 0 0 5px var(--color-gold),
        inset 0 0 0 9px var(--color-accent-deep),
        inset 0 0 0 10px var(--color-gold),
        0 14px 30px rgb(60 4 8 / 40%);
    }
    .well {
      --angle: calc(var(--position) * 45deg);
      position: absolute;
      top: 50%;
      left: 50%;
      width: 25%;
      height: 25%;
      margin: -12.5%;
      border-radius: 50%;
      background: #620810;
      box-shadow: inset 0 3px 7px rgb(0 0 0 / 45%);
      transform: rotate(var(--angle)) translateY(-136%) rotate(calc(-1 * var(--angle)));
    }
    .well button {
      position: relative;
      width: 100%;
      height: 100%;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: none;
      animation: drop 0.45s cubic-bezier(0.3, 1.6, 0.6, 1);
      cursor: pointer;
    }
    img,
    .well span {
      display: grid;
      place-items: center;
      width: 100%;
      height: 100%;
      border: 2px solid var(--color-gold);
      border-radius: 50%;
      object-fit: cover;
    }
    .well span {
      padding: 6px;
      background: var(--color-gold-dim);
      color: var(--color-accent-soft);
      font-size: 14px;
      font-weight: 700;
      line-height: 1.1;
    }
    b {
      position: absolute;
      top: -4px;
      right: -4px;
      min-width: 24px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--color-gold);
      color: var(--color-text-primary);
      font-size: 14px;
      line-height: 24px;
      animation: bump 0.3s;
    }
    .centre {
      position: absolute;
      inset: 31%;
      display: grid;
      place-content: center;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: var(--color-gold);
      color: var(--color-text-primary);
      font-size: 13px;
      font-weight: 600;
      line-height: 1.2;
      cursor: pointer;
    }
    .centre strong {
      font-size: 18px;
    }
    @keyframes drop {
      from {
        transform: translateY(70px) scale(1.5);
        opacity: 0;
      }
    }
    @keyframes bump {
      50% {
        transform: scale(1.45);
      }
    }
  `,
})
export class GiftTray {
  readonly openProduct = output<Product>();
  readonly viewOrder = output();
  protected readonly draft = inject(OrderDraft);

  protected readonly wells = computed(() => {
    const products = this.draft.catalog()?.products ?? [];
    return Array.from({ length: WELL_COUNT }, (_, index) => {
      const item = this.draft.items()[index];
      const product = item && products.find((candidate) => candidate.id === item.productId);
      return { key: product?.id ?? `empty-${index}`, product, quantity: item?.quantity ?? 0 };
    });
  });
  protected readonly hiddenCount = computed(() => Math.max(0, this.draft.items().length - WELL_COUNT));
}
