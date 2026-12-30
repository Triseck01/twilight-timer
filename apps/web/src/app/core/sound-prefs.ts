import { inject, Service, signal } from '@angular/core';
import { STORAGE } from './storage';

export const SOUND_KEY = 'twilight-timer.sound.v1';

/** Wählbare Warntöne (M8 W4); Namen im Wörterbuch unter `tone.<id>`. */
export const TONES = ['ping', 'comm', 'gong', 'alarm', 'crystal'] as const;
export type ToneId = (typeof TONES)[number];

interface Prefs {
  readonly enabled: boolean;
  readonly tone: ToneId;
}
const DEFAULT: Prefs = { enabled: true, tone: 'ping' };

/**
 * Warntöne an/aus und Ton-Auswahl (M8 W4, W5). Geräte-Einstellung, nicht Teil der Spielkonfiguration:
 * wirkt sofort, auch im laufenden Spiel.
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
      if (typeof enabled !== 'boolean' || !TONES.includes(tone as ToneId)) return DEFAULT;
      return { enabled, tone: tone as ToneId };
    } catch {
      return DEFAULT;
    }
  }
}
