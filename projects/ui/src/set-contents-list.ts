import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Lists what is inside one set. Shows nothing for a product that is not a set. */
@Component({
  selector: 'ui-set-contents-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (contents(); as items) {
      <p>Each {{ unit() }} has:</p>
      <ul>
        @for (item of items; track $index) {
          <li>{{ item }}</li>
        }
      </ul>
    }
  `,
  styles: `
    :host {
      display: block;
      color: var(--color-text-secondary);
      font-size: 15px;
      font-weight: 400;
      line-height: 1.4;
    }
    ul {
      padding-left: 20px;
      list-style: disc;
    }
    li {
      overflow-wrap: anywhere;
    }
  `,
})
export class SetContentsList {
  readonly contents = input<readonly string[]>();
  /** Such as set or box. */
  readonly unit = input.required<string>();
}
