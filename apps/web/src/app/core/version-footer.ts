import { Component, inject } from '@angular/core';
import { I18n } from './i18n/i18n';

/** Versionsanzeige am Seitenende, im Seitenfluss (M8-A A3) – nur Startseite und Einstellungen, nicht im Spiel. */
@Component({
  selector: 'app-version-footer',
  template: `
    <footer class="version">
      {{ t('app.version') }} <span data-testid="build-version">{{ buildVersion }}</span>
    </footer>
  `,
  styles: `
    .version {
      margin-top: 2rem;
      color: var(--tt-muted);
      font-size: 0.85rem;
    }
  `,
})
export class VersionFooter {
  protected readonly t = inject(I18n).t;
  protected readonly buildVersion = BUILD_VERSION;
}
