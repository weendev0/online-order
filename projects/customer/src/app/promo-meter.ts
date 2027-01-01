import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RinggitPipe } from '@ui';
import { OrderDraft } from './order-draft';

/** Fills one spot for each Promo pack and shows how many more are needed for the offer. */
@Component({
  selector: 'app-promo-meter',
  imports: [RinggitPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (progress(); as progress) {
      <div class="spots" aria-hidden="true">
        @for (isFilled of progress.spots; track $index) {
          <i [class.filled]="isFilled"></i>
        }
      </div>
      <div>
        <strong>Any {{ progress.size }} Promo packs for {{ progress.price | ringgit }}</strong>
        <p role="status">{{ progress.message }}</p>
        @if (progress.saving > 0) {
          <p>You save {{ progress.saving | ringgit }} so far.</p>
        }
        <small>West Malaysia only</small>
      </div>
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 16px;
      border-radius: 16px;
      background: var(--color-gold-dim);
      color: var(--color-gold-ink);
    }
    .spots {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    i {
      width: 30px;
      height: 20px;
      border: 2px dashed var(--color-gold-ink);
      border-radius: 5px;
      transition:
        background 0.25s,
        transform 0.25s;
    }
    i.filled {
      border-style: solid;
      border-color: var(--color-accent);
      background: var(--color-accent);
      transform: scale(1.1);
    }
    p {
      font-size: 15px;
    }
    small {
      font-size: 13px;
    }
  `,
})
export class PromoMeter {
  private readonly draft = inject(OrderDraft);

  protected readonly progress = computed(() => {
    const catalog = this.draft.catalog();
    if (!catalog) return null;

    const { bundleSize, bundlePrice, isRepeatable } = catalog.promotion;
    const packs = (this.draft.pricing()?.lines ?? [])
      .filter((line) => line.isPromoEligible)
      .reduce((count, line) => count + line.quantity, 0);
    const isComplete = packs >= bundleSize && (packs % bundleSize === 0 || !isRepeatable);
    const filled = isComplete ? bundleSize : packs % bundleSize;

    return {
      size: bundleSize,
      price: bundlePrice,
      saving: this.draft.pricing()?.discount ?? 0,
      spots: Array.from({ length: bundleSize }, (_, index) => index < filled),
      message: describe(packs, bundleSize - filled, isComplete),
    };
  });
}

function describe(packs: number, missing: number, isComplete: boolean): string {
  if (isComplete) return 'Promo price unlocked.';
  if (packs === 0) return 'Mix as you like.';
  return `Add ${missing} more to get the promo price.`;
}
