import { inject, Service, signal } from '@angular/core';
import { SoundPrefs, type ToneId } from '../core/sound-prefs';
import { emptyDraft } from './new-game-draft';

/**
 * Eingaben von „Neues Spiel“ über einen Seitenwechsel hinweg (M7-V R2: Abstecher in die Einstellungen).
 * Nur im Arbeitsspeicher; ohne Rückweg beginnt „Neues Spiel“ frisch.
 */
@Service()
export class NewGameDraftStore {
  readonly step = signal<1 | 2 | 3>(1);
  readonly draft = signal(emptyDraft());
  private readonly prefs = inject(SoundPrefs);
  /** Warnton des neuen Spiels (M8-T T2); vorausgewählt der zuletzt genutzte. */
  readonly tone = signal<ToneId>(this.prefs.tone());

  reset(): void {
    this.step.set(1);
    this.draft.set(emptyDraft());
    this.tone.set(this.prefs.tone());
  }
}
