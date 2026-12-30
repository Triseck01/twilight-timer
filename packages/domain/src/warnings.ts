import { clockView } from './game';
import type { GameState } from './types';

/**
 * Warnung zur laufenden Uhr (M8, Schwellen vom Nutzer festgelegt).
 * `pulse`: was pulsiert – die Fläche des Spielers oder (Diskussion) das ganze Feld.
 * `passed`: Zahl der überschrittenen Ton-Schwellen. Sie steigt nur, solange die Uhr läuft; die Oberfläche spielt
 * einen Ton, wenn sie zwischen zwei Takten ohne Zustandswechsel steigt (kein Nachholen nach Pause, Undo, Neuladen).
 */
export interface ClockWarning {
  readonly pulse: 'player' | 'panel' | null;
  readonly passed: number;
}

const NONE: ClockWarning = { pulse: null, passed: 0 };
const SEC = 1000;

/** Ton-Schwellen in Sekunden Restzeit; 0 heißt „abgelaufen“ (Restzeit < 0, wie die rote Anzeige). */
const TURN_TONES = [5];
const BANK_TONES = [600, 300, 180, 60, 0];
const PICK_VOTE_TONES = [30, 0];
const DISCUSSION_TONES = [30, 0];

const crossed = (remainingMs: number, tones: readonly number[]) =>
  tones.filter((t) => (t === 0 ? remainingMs < 0 : remainingMs <= t * SEC)).length;

export function clockWarning(state: GameState, nowMs: number): ClockWarning {
  const view = clockView(state, nowMs);
  const result = (pulse: boolean, passed: number, area: 'player' | 'panel' = 'player'): ClockWarning => ({
    pulse: pulse && !state.pause ? area : null,
    passed,
  });
  switch (view.kind) {
    case 'turn': {
      if (view.announceMs > 0) return NONE;
      const turnOver = view.remainingMs < 0;
      // Bank-Schwellen auf der Live-Bank: lag sie schon zu Zugbeginn darunter, gelten sie als überschritten.
      const passed = crossed(view.remainingMs, TURN_TONES) + crossed(view.bankMs, BANK_TONES);
      const pulse = turnOver ? view.bankMs <= 300 * SEC : view.remainingMs <= 30 * SEC;
      return result(pulse, passed);
    }
    case 'pick':
    case 'vote':
      if (view.announceMs > 0) return NONE;
      return result(view.remainingMs <= 60 * SEC, crossed(view.remainingMs, PICK_VOTE_TONES));
    case 'discussion':
      return result(view.remainingMs <= 120 * SEC, crossed(view.remainingMs, DISCUSSION_TONES), 'panel');
    default:
      return NONE;
  }
}
