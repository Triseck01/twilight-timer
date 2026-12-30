import { afterNextRender, Component, computed, effect, type ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InterventionsDialog } from './interventions/interventions-dialog';
import { EndGameButton } from './end-game-button';
import { formatDuration } from '@twilight-timer/domain';
import { I18n } from '../core/i18n/i18n';
import { SoundPrefs } from '../core/sound-prefs';
import { Ticker } from '../core/ticker';
import { GameSession } from './game-session';

/** Rechte Spalte: Pause (prominent), Rückgängig, Wiederholen; Pause als Vollbild-Overlay (Konzept §4.9). */
@Component({
  selector: 'app-game-controls',
  imports: [RouterLink, InterventionsDialog, EndGameButton],
  template: `
    <nav class="controls" [attr.aria-label]="t('controls.label')">
      @if (prominent()) {
        <button type="button" class="interventions prominent" [disabled]="paused()" (click)="openInterventions()">
          {{ t('controls.interventions') }}
        </button>
      }
      <button type="button" class="pause" [disabled]="paused()" (click)="pause()">{{ t('controls.pause') }}</button>
      <button type="button" [disabled]="!session.canUndo() || paused()" (click)="session.undo()">{{ t('controls.undo') }}</button>
      <button type="button" [disabled]="!session.canRedo() || paused()" (click)="session.redo()">{{ t('controls.redo') }}</button>
      @if (!prominent()) {
        <button type="button" class="interventions" [disabled]="paused()" (click)="openInterventions()">
          {{ t('controls.interventions') }}
        </button>
      }
      <div class="menu-row">
        <a routerLink="/" class="button menu">{{ t('controls.mainMenu') }}</a>
        <!-- Warntöne an/aus (M8 W5): gleiche Einstellung wie in den Einstellungen. -->
        <button type="button" class="sound" [attr.aria-label]="t('controls.sound')" [attr.aria-pressed]="sound.enabled()" (click)="sound.toggle()">
          <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
            @if (sound.enabled()) {
              <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            } @else {
              <path data-testid="sound-off" d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
            }
          </svg>
        </button>
      </div>
      @if (session.game()?.step?.kind !== 'status') {
        <app-end-game-button />
      }
    </nav>
    @if (interventions()) {
      <app-interventions-dialog (done)="closeInterventions()" />
    }
    @if (paused()) {
      <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="pause-title" data-testid="pause-overlay">
        <h2 id="pause-title">{{ t('pause.title') }}</h2>
        <p>
          {{ t('pause.duration') }}: <span data-testid="pause-duration">{{ pauseDuration() }}</span>
        </p>
        <button #resumeButton type="button" class="primary resume" (click)="resume()">{{ t('pause.resume') }}</button>
        <a routerLink="/" class="button">{{ t('controls.mainMenu') }}</a>
      </div>
    }
  `,
  styles: `
    .controls {
      display: grid;
      gap: 0.75rem;
    }
    .pause {
      min-height: 6rem;
      font-size: 1.5rem;
      font-weight: 800;
      border-color: var(--tt-accent);
    }
    .menu-row {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.75rem;
    }
    .menu {
      flex: 1;
    }
    .sound {
      flex: none;
      display: grid;
      place-items: center;
      padding: 0 0.6rem;
    }
    .interventions {
      margin-top: 0.5rem;
    }
    .interventions.prominent {
      margin-top: 0;
      min-height: 4.5rem;
      font-size: 1.25rem;
      font-weight: 700;
      border-color: var(--tt-accent);
    }
    .overlay {
      position: fixed;
      inset: 0;
      z-index: 20;
      display: grid;
      place-content: center;
      justify-items: center;
      gap: 1.5rem;
      background: rgb(8 9 12 / 94%);
      text-align: center;
    }
    .overlay h2 {
      font-size: 4rem;
      color: var(--tt-fg);
      margin: 0;
    }
    .overlay p {
      font-size: 1.5rem;
      margin: 0;
    }
    .resume {
      min-width: 20rem;
      min-height: 6rem;
      font-size: 2rem;
    }
  `,
})
export class GameControls {
  protected readonly session = inject(GameSession);
  protected readonly sound = inject(SoundPrefs);
  private readonly ticker = inject(Ticker);
  private readonly injector = inject(Injector);
  protected readonly t = inject(I18n).t;
  private readonly resumeButton = viewChild<ElementRef<HTMLButtonElement>>('resumeButton');

  protected readonly paused = computed(() => !!this.session.game()?.pause);
  protected readonly interventions = signal(false);
  /** Mit Thunder's Edge steht „Eingriffe“ oben und groß (Konzept §6). */
  protected readonly prominent = computed(() => !!this.session.game()?.variants.thundersEdge);
  protected readonly pauseDuration = computed(() => {
    const since = this.session.game()?.pause?.since;
    return since === undefined ? '' : formatDuration(Math.max(0, this.ticker.now() - since) / 1000);
  });

  constructor() {
    // Fokus auf „Fortsetzen“, sobald das Overlay erscheint.
    effect(() => {
      const button = this.resumeButton();
      if (button) afterNextRender(() => button.nativeElement.focus(), { injector: this.injector });
    });
  }

  /** Solange „Eingriffe“ offen ist, stehen alle Uhren (M7-V E1). */
  protected openInterventions(): void {
    this.session.hold();
    this.interventions.set(true);
  }

  protected closeInterventions(): void {
    this.interventions.set(false);
    this.session.release();
  }

  protected pause(): void {
    this.session.dispatch({ type: 'pause' });
  }

  protected resume(): void {
    this.session.dispatch({ type: 'resume' });
  }
}
