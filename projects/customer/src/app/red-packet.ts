import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A red packet that opens and shows the order number. */
@Component({
  selector: 'app-red-packet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="packet">
      <p class="card-inside">
        Order number<strong class="number">{{ orderNumber() }}</strong>
      </p>
      <div class="front"></div>
      <div class="flap"></div>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      place-items: center;
      padding: 70px 0 8px;
      perspective: 700px;
    }
    .packet {
      position: relative;
      width: 210px;
      height: 190px;
      border-radius: 16px;
      background: var(--color-accent-deep);
    }
    .card-inside {
      position: absolute;
      inset: 10px 14px;
      display: grid;
      align-content: start;
      justify-items: center;
      padding-top: 14px;
      border-radius: 12px;
      background: var(--color-gold-dim);
      color: var(--color-gold-ink);
      transform: translateY(-72px);
      animation: slide 0.6s 0.5s backwards cubic-bezier(0.2, 1.3, 0.5, 1);
    }
    strong {
      color: var(--color-text-primary);
      font-size: 30px;
      line-height: 1.1;
    }
    .front {
      position: absolute;
      inset: 24px 0 0;
      border-radius: 0 0 16px 16px;
      background: var(--color-accent);
      border-top: 3px solid var(--color-gold);
    }
    .flap {
      position: absolute;
      inset: 0 0 auto;
      height: 76px;
      border-radius: 16px 16px 50% 50%;
      background: var(--color-accent);
      border-bottom: 3px solid var(--color-gold);
      transform-origin: top;
      opacity: 0;
      animation: open 0.5s 0.1s backwards ease-in;
    }
    @keyframes slide {
      from {
        transform: translateY(20px);
      }
    }
    @keyframes open {
      from {
        opacity: 1;
        transform: rotateX(0);
      }
      90% {
        opacity: 1;
      }
      to {
        opacity: 0;
        transform: rotateX(100deg);
      }
    }
  `,
})
export class RedPacket {
  readonly orderNumber = input.required<string>();
}
