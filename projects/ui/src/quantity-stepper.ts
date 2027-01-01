import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MAX_QUANTITY } from '@core';

@Component({
  selector: 'ui-quantity-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (quantity() > 0) {
      <button type="button" (click)="change(-1)" [attr.aria-label]="'Remove one ' + label()">−</button>
      <input
        type="number"
        inputmode="numeric"
        min="0"
        [max]="maxQuantity"
        [value]="quantity()"
        (change)="type($event)"
        [attr.aria-label]="'Quantity of ' + label()"
      />
    }
    <button
      type="button"
      class="add"
      (click)="change(1)"
      [disabled]="quantity() >= maxQuantity"
      [attr.aria-label]="'Add one ' + label()"
    >
      +
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      background: var(--color-accent-dim);
    }
    button {
      width: 44px;
      height: 44px;
      border: 0;
      border-radius: 50%;
      background: none;
      color: var(--color-accent-soft);
      font-size: 22px;
      font-weight: 600;
      line-height: 1;
      cursor: pointer;
    }
    .add {
      background: var(--color-accent);
      color: var(--color-on-accent);
    }
    button:disabled {
      opacity: 0.4;
    }
    input {
      width: 40px;
      height: 44px;
      padding: 0;
      border: 0;
      background: none;
      text-align: center;
      font-size: 17px;
      font-weight: 700;
      appearance: textfield;
    }
    input::-webkit-inner-spin-button {
      appearance: none;
      margin: 0;
    }
  `,
})
export class QuantityStepper {
  readonly label = input.required<string>();
  readonly quantity = input.required<number>();
  readonly quantityChange = output<number>();
  protected readonly maxQuantity = MAX_QUANTITY;

  protected change(step: number): void {
    this.emit(this.quantity() + step);
  }

  protected type(event: Event): void {
    const field = event.target as HTMLInputElement;
    const quantity = this.clamp(Math.trunc(Number(field.value)) || 0);
    field.value = String(quantity);
    this.emit(quantity);
  }

  private emit(quantity: number): void {
    this.quantityChange.emit(this.clamp(quantity));
  }

  private clamp(quantity: number): number {
    return Math.min(MAX_QUANTITY, Math.max(0, quantity));
  }
}
