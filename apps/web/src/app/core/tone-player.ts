import { DestroyRef, DOCUMENT, inject, InjectionToken, Service } from '@angular/core';
import type { ToneId } from './sound-prefs';
import { playTone } from './tones';

/** Erzeugt den Audio-Kontext; `null`, wenn der Browser keinen hat (z. B. in Tests). */
export const AUDIO_CONTEXT = new InjectionToken<() => AudioContext | null>('AUDIO_CONTEXT', {
  factory: () => () => (typeof AudioContext === 'undefined' ? null : new AudioContext()),
});

/**
 * Spielt Warntöne (M8). Safari gibt Ton erst nach einer Berührung frei: Der Kontext wird bei der ersten
 * Berührung angelegt bzw. fortgesetzt, danach dürfen auch zeitgesteuerte Töne spielen.
 */
@Service()
export class TonePlayer {
  private readonly create = inject(AUDIO_CONTEXT);
  private ctx: AudioContext | null = null;

  constructor() {
    const doc = inject(DOCUMENT);
    const unlock = () => this.unlock();
    doc.addEventListener('pointerdown', unlock);
    inject(DestroyRef).onDestroy(() => doc.removeEventListener('pointerdown', unlock));
  }

  play(id: ToneId): void {
    const ctx = this.unlock();
    if (!ctx) return;
    try {
      playTone(ctx, id);
    } catch {
      // Ton ist Zusatz; das Pulsieren warnt trotzdem.
    }
  }

  private unlock(): AudioContext | null {
    try {
      this.ctx ??= this.create();
      if (this.ctx?.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }
}
