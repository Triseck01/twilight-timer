import { inject, Service, signal } from '@angular/core';
import { STORAGE } from './storage';

export const SOUND_KEY = 'twilight-timer.sound.v1';

/** Wählbare Warntöne (M8-T T1, Auswahl des Nutzers aus der Probe-Seite); Namen im Wörterbuch unter `tone.<id>`. */
export const TONES = [
  'bridge', 'holo', 'council', 'throne', 'archive', 'wormhole', 'naalu', 'hacan',
  'drum', 'brass', 'choir', 'alert', 'reactor', 'jump', 'transponder', 'relic', 'nekro', 'fracture',
] as const;
export type ToneId = (typeof TONES)[number];
export const DEFAULT_TONE: ToneId = 'bridge';
export const isTone = (x: unknown): x is ToneId => TONES.includes(x as ToneId);

interface Prefs {
  readonly enabled: boolean;
  readonly tone: ToneId;
}
const DEFAULT: Prefs = { enabled: true, tone: DEFAULT_TONE };

/**
 * Warntöne an/aus (Gerät, wirkt sofort auch im laufenden Spiel) und Standardton für neue Spiele
 * (= zuletzt genutzter Ton; der Ton eines Spiels liegt bei `GameSession`, M8-T T3).
 */
@Service()
export class SoundPrefs {
  private readonly storage = inject(STORAGE);
  private readonly state = signal<Prefs>(this.load());
  readonly enabled = () => this.state().enabled;
  readonly tone = () => this.state().tone;

  setEnabled(enabled: boolean): void {
    this.save({ ...this.state(), enabled });
  }

  toggle(): void {
    this.setEnabled(!this.state().enabled);
  }

  setTone(tone: ToneId): void {
    this.save({ ...this.state(), tone });
  }

  private save(prefs: Prefs): void {
    this.state.set(prefs);
    try {
      this.storage?.setItem(SOUND_KEY, JSON.stringify(prefs));
    } catch {
      // Speicher voll oder blockiert: gilt für diese Sitzung.
    }
  }

  private load(): Prefs {
    try {
      const raw: unknown = JSON.parse(this.storage?.getItem(SOUND_KEY) ?? 'null');
      if (typeof raw !== 'object' || raw === null) return DEFAULT;
      const { enabled, tone } = raw as Record<string, unknown>;
      // Töne aus M8 (ping, comm …) gibt es nicht mehr → Standardton; an/aus bleibt erhalten (T5).
      return { enabled: typeof enabled === 'boolean' ? enabled : DEFAULT.enabled, tone: isTone(tone) ? tone : DEFAULT_TONE };
    } catch {
      return DEFAULT;
    }
  }
}
