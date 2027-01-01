import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Thanks customers once the last order date has passed. */
@Component({
  selector: 'app-closed-page',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 120 190" aria-hidden="true">
      <path class="string" d="M60 0v34M60 128v20" />
      <rect class="gold" x="40" y="32" width="40" height="10" rx="3" />
      <ellipse class="lantern" cx="60" cy="82" rx="54" ry="42" />
      <path class="rib" d="M60 40v84M60 40c-38 10-38 74 0 84M60 40c38 10 38 74 0 84" />
      <rect class="gold" x="40" y="122" width="40" height="10" rx="3" />
      <path class="string" d="M50 148v36M60 148v42M70 148v36M48 148h24" />
    </svg>
    <h1>Orders are closed for this New Year</h1>
    <p>
      Our last order day was <strong>{{ lastOrderDate() | date: 'd MMMM yyyy' }}</strong>. Thank you so much for your
      support!
    </p>
    <p>Already ordered? We have your order. Contact us if you have any questions.</p>
    <p class="wish" lang="zh">新年快乐 · 恭喜发财</p>
  `,
  styles: `
    :host {
      display: grid;
      align-content: center;
      justify-items: center;
      gap: 16px;
      min-height: 100dvh;
      padding: calc(env(safe-area-inset-top) + 24px) 24px calc(env(safe-area-inset-bottom) + 40px);
      background: var(--color-accent);
      color: var(--color-on-accent);
      text-align: center;
      font-size: 17px;
    }
    h1,
    p {
      max-width: 420px;
    }
    svg {
      width: 150px;
      transform-origin: top;
      animation: sway 4s ease-in-out infinite alternate;
    }
    .lantern {
      fill: var(--color-accent-deep);
      stroke: var(--color-gold);
      stroke-width: 3;
    }
    .gold {
      fill: var(--color-gold);
    }
    .rib,
    .string {
      fill: none;
      stroke: var(--color-gold);
      stroke-width: 2;
    }
    .wish {
      color: var(--color-gold);
      font-size: 24px;
      font-weight: 700;
    }
    @keyframes sway {
      from {
        transform: rotate(-4deg);
      }
      to {
        transform: rotate(4deg);
      }
    }
  `,
})
export class ClosedPage {
  readonly lastOrderDate = input.required<string>();
}
