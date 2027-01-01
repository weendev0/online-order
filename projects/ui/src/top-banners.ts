import { ChangeDetectionStrategy, Component, DestroyRef, DOCUMENT, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import { IS_DEMO } from './backend-url';

const UPDATE_CHECK_INTERVAL_MS = 10 * 60_000;

/** Shows that the app is a demo, and offers a reload when a new version was downloaded. */
@Component({
  selector: 'ui-top-banners',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isDemo) {
      <p class="demo">Demo: nothing is sent. Orders stay on this device.</p>
    }
    @if (updateReady()) {
      <div class="update" role="status">
        <span>A new version is ready</span>
        <button type="button" class="later" (click)="updateReady.set(false)">Later</button>
        <button type="button" (click)="reload()">Reload</button>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      color: var(--color-gold-ink);
      font-size: 14px;
      font-weight: 600;
    }
    .demo {
      padding: calc(env(safe-area-inset-top) + 8px) 16px 8px;
      background: var(--color-gold-dim);
      text-align: center;
    }
    /* Floats above the tab bar and the "View my order" button, so it is seen at any scroll position. */
    .update {
      position: fixed;
      z-index: 11;
      inset: auto 0 calc(env(safe-area-inset-bottom) + 136px);
      display: flex;
      align-items: center;
      gap: 8px;
      width: min(560px, calc(100% - 32px));
      margin: 0 auto;
      padding: 8px 8px 8px 16px;
      border-radius: var(--radius-card);
      background: var(--color-gold-dim);
      box-shadow: 0 8px 24px rgb(60 4 8 / 35%);
    }
    .update span {
      flex: 1;
    }
    button {
      min-height: 44px;
      padding: 0 16px;
      border: 0;
      border-radius: 999px;
      background: var(--color-accent);
      color: var(--color-on-accent);
      font-weight: 700;
    }
    .later {
      background: none;
      color: inherit;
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

    // iOS rarely restarts a Home Screen app, so also check each time it comes back and while it stays open.
    const checkWhenVisible = () => {
      if (this.document.visibilityState === 'visible') this.updates.checkForUpdate().catch(() => undefined);
    };
    const timer = setInterval(checkWhenVisible, UPDATE_CHECK_INTERVAL_MS);
    this.document.addEventListener('visibilitychange', checkWhenVisible);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      this.document.removeEventListener('visibilitychange', checkWhenVisible);
    });
  }

  protected reload(): void {
    this.document.location.reload();
  }
}
