import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

export interface Tab<Id extends string = string> {
  readonly id: Id;
  readonly label: string;
  /** SVG path data of the 24×24 icon. */
  readonly icon: string;
  readonly badge?: number;
}

@Component({
  selector: 'ui-tab-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Main">
      @for (tab of tabs(); track tab.id) {
        <button
          type="button"
          [class.active]="tab.id === selected()"
          [attr.aria-current]="tab.id === selected() ? 'page' : null"
          (click)="selected.set(tab.id)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="tab.icon" /></svg>
          <span>{{ tab.label }}</span>
          @if (tab.badge) {
            <b [attr.aria-label]="tab.badge + ' items'">{{ tab.badge }}</b>
          }
        </button>
      }
    </nav>
  `,
  styles: `
    nav {
      position: fixed;
      z-index: 10;
      inset: auto 0 0;
      display: flex;
      justify-content: space-around;
      padding: 6px 0 calc(env(safe-area-inset-bottom) + 6px);
      border-top: 1px solid var(--color-border);
      background: var(--color-tab-bar);
      backdrop-filter: blur(12px);
    }
    button {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      min-width: 84px;
      min-height: 48px;
      border: 0;
      background: none;
      color: var(--color-text-secondary);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    button.active {
      color: var(--color-accent-text);
    }
    svg {
      width: 24px;
      height: 24px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    b {
      position: absolute;
      top: 0;
      left: calc(50% + 6px);
      min-width: 20px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--color-accent);
      color: var(--color-on-accent);
      line-height: 20px;
    }
  `,
})
export class TabBar<Id extends string> {
  readonly tabs = input.required<readonly Tab<Id>[]>();
  readonly selected = model.required<Id>();
}
