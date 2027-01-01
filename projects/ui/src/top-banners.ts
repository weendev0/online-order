import { ChangeDetectionStrategy, Component, DestroyRef, DOCUMENT, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import { IS_DEMO } from './backend-url';

/** Shows that the app is a demo, and offers a reload when a new version was downloaded. */
@Component({
  selector: 'ui-top-banners',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isDemo) {
      <p>Demo: nothing is sent. Orders stay on this device.</p>
    }
    @if (updateReady()) {
      <p role="status">A new version is ready <button type="button" (click)="reload()">Reload</button></p>
    }
  `,
  styles: `
    :host {
      display: block;
      background: var(--color-gold-dim);
      color: var(--color-gold-ink);
      text-align: center;
      font-size: 14px;
      font-weight: 600;
    }
    p {
      padding: 8px 16px;
    }
    p:first-of-type {
      padding-top: calc(env(safe-area-inset-top) + 8px);
    }
    button {
      min-height: 44px;
      margin-left: 8px;
      padding: 0 16px;
      border: 0;
      border-radius: 999px;
      background: var(--color-accent);
      color: var(--color-on-accent);
      font-weight: 700;
    }
  `,
})
export class TopBanners {
  private readonly updates = inject(SwUpdate);
  private readonly document = inject(DOCUMENT);

  protected readonly isDemo = IS_DEMO;
  protected readonly updateReady = signal(false);

  constructor() {
    if (!this.updates.isEnabled) return;

    this.updates.versionUpdates
      .pipe(
        filter((event) => event.type === 'VERSION_READY'),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.updateReady.set(true));

    // iOS rarely restarts a Home Screen app, so also check each time it comes back.
    const checkWhenVisible = () => {
      if (this.document.visibilityState === 'visible') this.updates.checkForUpdate().catch(() => undefined);
    };
    this.document.addEventListener('visibilitychange', checkWhenVisible);
    inject(DestroyRef).onDestroy(() => this.document.removeEventListener('visibilitychange', checkWhenVisible));
  }

  protected reload(): void {
    this.document.location.reload();
  }
}
