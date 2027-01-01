import { computed, effect, inject, Service, untracked } from '@angular/core';
import { clockWarning, type ClockWarning, type GameState } from '@twilight-timer/domain';
import { SoundPrefs } from '../core/sound-prefs';
import { Ticker } from '../core/ticker';
import { TonePlayer } from '../core/tone-player';
import { GameSession } from './game-session';

/** Größter Abstand zweier Takte, der noch als „durchgehend gelaufen“ gilt (Ticker: 250 ms). */
const MAX_GAP_MS = 2000;
const NONE: ClockWarning = { pulse: null, passed: 0 };

/**
 * Warnungen zur laufenden Uhr (M8): `pulse` für die Ansichten, Töne beim Überschreiten einer Schwelle.
 * Ein Ton erklingt nur, wenn zwischen zwei Takten derselbe Spielzustand galt und höchstens `MAX_GAP_MS`
 * vergangen sind – so gibt es nach Pause, Undo, Neuladen, „Eingriffe“ oder Hintergrund keinen nachgeholten Ton (W3).
 */
@Service()
export class Warnings {
  private readonly session = inject(GameSession);
  private readonly ticker = inject(Ticker);
  private readonly prefs = inject(SoundPrefs);
  private readonly player = inject(TonePlayer);

  private readonly current = computed(() => {
    const g = this.session.game();
    return g ? clockWarning(g, this.ticker.now()) : NONE;
  });
  readonly pulse = computed(() => this.current().pulse);

  private last: { game: GameState | null; nowMs: number; passed: number } = { game: null, nowMs: 0, passed: 0 };

  constructor() {
    effect(() => {
      const game = this.session.game();
      const nowMs = this.ticker.now();
      const { passed } = this.current();
      const prev = this.last;
      this.last = { game, nowMs, passed };
      const continuous = game !== null && game === prev.game && nowMs - prev.nowMs <= MAX_GAP_MS;
      if (continuous && passed > prev.passed && untracked(() => this.prefs.enabled())) {
        this.player.play(untracked(() => this.session.tone()));
      }
    });
  }
}
