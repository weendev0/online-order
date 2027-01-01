import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Product } from '@core';
import { QuantityStepper, RinggitPipe, SetContentsList } from '@ui';
import { OrderDraft } from './order-draft';
import { PromoMeter } from './promo-meter';

/** Slides up with a large photo and the details of one product. */
@Component({
  selector: 'app-product-sheet',
  imports: [PromoMeter, QuantityStepper, RinggitPipe, SetContentsList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog aria-labelledby="sheet-title" (close)="closed.emit()" (click)="closeOnBackdrop($event)">
      <div class="content">
        @if (product().imageUrl) {
          <img [src]="product().imageUrl" alt="" />
        }
        <button type="button" class="close" aria-label="Close" (click)="dialog.close()">×</button>
        <div class="text">
          <h2 id="sheet-title">{{ product().name }}</h2>
          @if (product().chineseName) {
            <p class="muted" lang="zh">{{ product().chineseName }}</p>
          }
          @if (draft.setContents().get(product().id); as contents) {
            <ui-set-contents-list [contents]="contents" [unit]="product().unit" />
          } @else if (product().description) {
            <p>{{ product().description }}</p>
          }
          @if (product().isPromoEligible) {
            <app-promo-meter />
          }
          <div class="buy">
            <p>
              <strong class="number">{{ product().price | ringgit }}</strong> / {{ product().unit }}
            </p>
            <ui-quantity-stepper
              [label]="product().name"
              [quantity]="draft.quantityOf(product().id)"
              (quantityChange)="draft.setQuantity(product().id, $event)"
            />
          </div>
          <button type="button" class="button" (click)="dialog.close()">Done</button>
        </div>
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      width: 100%;
      max-width: 560px;
      max-height: 92dvh;
      margin: auto auto 0;
      padding: 0;
      border: 0;
      border-radius: 28px 28px 0 0;
      background: var(--color-surface);
      color: inherit;
    }
    dialog[open] {
      animation: rise 0.3s cubic-bezier(0.2, 0.9, 0.3, 1);
    }
    dialog::backdrop {
      background: rgb(60 4 8 / 60%);
    }
    .content {
      position: relative;
    }
    img {
      display: block;
      width: 100%;
      aspect-ratio: 4 / 3;
      object-fit: cover;
    }
    .close {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 44px;
      height: 44px;
      border: 0;
      border-radius: 50%;
      background: var(--color-surface);
      font-size: 26px;
      line-height: 1;
    }
    .text {
      display: grid;
      gap: 12px;
      padding: 20px 20px calc(env(safe-area-inset-bottom) + 20px);
    }
    h2 {
      padding-right: 44px;
      font-size: 24px;
    }
    .buy {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .buy strong {
      font-size: 24px;
    }
    @keyframes rise {
      from {
        transform: translateY(100%);
      }
    }
  `,
})
export class ProductSheet {
  readonly product = input.required<Product>();
  readonly closed = output();
  protected readonly draft = inject(OrderDraft);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected closeOnBackdrop(event: Event): void {
    if (event.target === this.dialog().nativeElement) this.dialog().nativeElement.close();
  }
}
