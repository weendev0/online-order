import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { QuantityStepper, RinggitPipe, SetContentsList } from '@ui';
import { OrderDraft } from './order-draft';

@Component({
  selector: 'app-my-order-page',
  imports: [QuantityStepper, ReactiveFormsModule, RinggitPipe, SetContentsList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="screen">
      <h1>My order</h1>
      @if (draft.pricing(); as pricing) {
        <section class="card">
          <ul>
            @for (line of pricing.lines; track line.productId) {
              <li>
                <div>
                  <h3>{{ line.productName }}</h3>
                  <p class="muted number">{{ line.unitPrice | ringgit }} / {{ line.unit }}</p>
                  <ui-set-contents-list [contents]="draft.setContents().get(line.productId)" [unit]="line.unit" />
                  <button
                    type="button"
                    (click)="draft.setQuantity(line.productId, 0)"
                    [attr.aria-label]="'Remove ' + line.productName"
                  >
                    Remove
                  </button>
                </div>
                <ui-quantity-stepper
                  [label]="line.productName"
                  [quantity]="line.quantity"
                  (quantityChange)="draft.setQuantity(line.productId, $event)"
                />
              </li>
            }
          </ul>
          <p class="sum">
            <span>Total</span><span class="number">{{ pricing.total | ringgit }}</span>
          </p>
          @if (pricing.discount > 0) {
            <p class="saving">You save {{ pricing.discount | ringgit }} with the promo</p>
          }
        </section>
        <button type="button" class="button quiet" (click)="addItems.emit()">Add more items</button>

        <form class="form" [formGroup]="form" (ngSubmit)="submit()">
          <h2>Your details</h2>
          <label class="field">
            Name
            <input formControlName="name" autocomplete="name" maxlength="100" />
            @if (showError('name')) {
              <small class="field-error">Please enter your name.</small>
            }
          </label>
          <label class="field">
            Phone number
            <input formControlName="phone" type="tel" autocomplete="tel" maxlength="20" placeholder="012-345 6789" />
            @if (showError('phone')) {
              <small class="field-error">Please enter a valid phone number.</small>
            }
          </label>
          <label class="field">
            Email
            <input
              formControlName="email"
              type="email"
              autocomplete="email"
              maxlength="254"
              placeholder="name@example.com"
            />
            @if (showError('email')) {
              <small class="field-error">Please enter a valid email.</small>
            } @else {
              <small>We will send your order summary here.</small>
            }
          </label>
          <fieldset>
            <legend>How would you like to get it?</legend>
            <label><input type="radio" formControlName="fulfilment" value="Pickup" /> Pickup</label>
            <label><input type="radio" formControlName="fulfilment" value="Delivery" /> Free delivery</label>
          </fieldset>
          @if (form.controls.fulfilment.value === 'Delivery') {
            <label class="field">
              <span>Delivery address <small>(optional)</small></span>
              <textarea formControlName="address" rows="3" autocomplete="street-address" maxlength="300"></textarea>
              <small>If you leave this empty, we will contact you for it.</small>
            </label>
          }
          <label class="field">
            <span>Notes <small>(optional)</small></span>
            <textarea formControlName="notes" rows="2" maxlength="300"></textarea>
          </label>
          <button type="submit" class="button">Check summary</button>
        </form>
      } @else {
        <p>You have not added any items yet.</p>
        <button type="button" class="button" (click)="addItems.emit()">See the items</button>
      }
    </div>
  `,
  styles: `
    li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 0;
      border-bottom: 1px solid var(--color-border);
    }
    li:first-child {
      padding-top: 0;
    }
    li button {
      min-height: 44px;
      padding: 0;
      border: 0;
      background: none;
      color: var(--color-accent-text);
      font-size: 15px;
      text-decoration: underline;
    }
    .sum {
      display: flex;
      justify-content: space-between;
      margin-top: 12px;
      font-size: 22px;
      font-weight: 800;
    }
    .saving {
      color: var(--color-good-ink);
      font-weight: 600;
    }
    form {
      margin-top: 12px;
    }
    fieldset {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      margin-bottom: 6px;
      padding: 0;
      font-weight: 600;
    }
    fieldset label {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 52px;
      padding: 0 12px;
      border: 1px solid var(--color-field-border);
      border-radius: 14px;
      background: var(--color-surface);
      font-weight: 600;
    }
    fieldset label:has(:checked) {
      border-color: var(--color-accent-text);
      background: var(--color-accent-dim);
    }
    input[type='radio'] {
      width: 20px;
      height: 20px;
      margin: 0;
      accent-color: var(--color-accent-text);
    }
  `,
})
export class MyOrderPage {
  readonly addItems = output();
  readonly checkSummary = output();
  protected readonly draft = inject(OrderDraft);
  protected readonly form = this.draft.customerForm;

  protected showError(field: 'name' | 'phone' | 'email'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.valid) this.checkSummary.emit();
  }
}
