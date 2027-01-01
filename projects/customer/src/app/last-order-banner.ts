import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Tells customers the last day they can order. */
@Component({
  selector: 'app-last-order-banner',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" /></svg>
    <p>
      Last day to order <strong>{{ date() | date: 'EEEE, d MMMM yyyy' }}</strong>
    </p>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      width: 100%;
      max-width: 420px;
      margin-inline: auto;
      padding: 12px 16px;
      border-radius: 16px;
      background: var(--color-gold);
      color: var(--color-text-primary);
      text-align: left;
      line-height: 1.3;
    }
    svg {
      flex: none;
      width: 30px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linejoin: round;
    }
    strong {
      display: block;
      font-size: 18px;
    }
  `,
})
export class LastOrderBanner {
  /** Such as 2027-02-05. */
  readonly date = input.required<string>();
}
