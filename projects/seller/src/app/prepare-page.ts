import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SetContentsList } from '@ui';
import { SellerStore } from './seller-store';

@Component({
  selector: 'app-prepare-page',
  imports: [SetContentsList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="screen">
      <header>
        <h1>To prepare</h1>
        <p class="muted">Counts New and Preparing orders.</p>
      </header>
      @if (store.summary().products.length > 0) {
        <ul class="card">
          @for (product of store.summary().products; track product.productId) {
            <li [class.done]="product.toPrepare === 0">
              <div>
                <h3>{{ product.productName }}</h3>
                <ui-set-contents-list [contents]="store.setContents().get(product.productId)" [unit]="product.unit" />
                <p class="muted">{{ product.totalOrdered - product.toPrepare }} of {{ product.totalOrdered }} done</p>
                <div class="bar">
                  <i [style.width.%]="((product.totalOrdered - product.toPrepare) / product.totalOrdered) * 100"></i>
                </div>
              </div>
              <p class="number">
                <strong>{{ product.toPrepare }}</strong> {{ product.unit }}
              </p>
            </li>
          }
        </ul>
      } @else {
        <p>Nothing to prepare yet.</p>
      }
    </div>
  `,
  styles: `
    .card > li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 12px 0;
      border-bottom: 1px solid var(--color-border);
    }
    .card > li > div {
      flex: 1;
    }
    .bar {
      height: 8px;
      margin-top: 6px;
      border-radius: 999px;
      background: var(--color-muted-dim);
      overflow: hidden;
    }
    .bar i {
      display: block;
      height: 100%;
      background: var(--color-good);
      transition: width 0.5s;
    }
    .card > li:last-child {
      border: 0;
    }
    strong {
      font-size: 26px;
    }
    .done {
      color: var(--color-text-secondary);
    }
  `,
})
export class PreparePage {
  protected readonly store = inject(SellerStore);
}
