import type { ToneId } from './sound-prefs';

/**
 * Warntöne, im Browser erzeugt (M8 W4, ADR 0010): keine Audiodateien, keine fremden Klänge.
 * Jeder Ton ist eine Folge kurzer Noten mit Hüllkurve; Dauer höchstens ~1,5 s.
 */
interface Note {
  readonly type: OscillatorType;
  /** Frequenz am Anfang und (optional) am Ende der Note (Gleiten). */
  readonly from: number;
  readonly to?: number;
  readonly startSec: number;
  readonly durSec: number;
  readonly gain: number;
}

const TONE_NOTES: Record<ToneId, readonly Note[]> = {
  // Sensor-Ping: heller Sinus mit leiserem Echo.
  ping: [
    { type: 'sine', from: 1320, startSec: 0, durSec: 0.6, gain: 0.5 },
    { type: 'sine', from: 1320, startSec: 0.32, durSec: 0.5, gain: 0.18 },
  ],
  // Komm-Signal: zwei kurze, aufsteigende Pieptöne.
  comm: [
    { type: 'square', from: 880, to: 1046, startSec: 0, durSec: 0.12, gain: 0.18 },
    { type: 'square', from: 1175, to: 1397, startSec: 0.17, durSec: 0.14, gain: 0.18 },
  ],
  // Ratsgong: tiefer Grundton mit unharmonischen Obertönen, langer Nachhall.
  gong: [
    { type: 'sine', from: 110, startSec: 0, durSec: 1.5, gain: 0.55 },
    { type: 'sine', from: 273, startSec: 0, durSec: 1.1, gain: 0.22 },
    { type: 'sine', from: 466, startSec: 0, durSec: 0.7, gain: 0.12 },
  ],
  // Roter Alarm: zweimal abfallender Sägezahn.
  alarm: [
    { type: 'sawtooth', from: 880, to: 520, startSec: 0, durSec: 0.28, gain: 0.16 },
    { type: 'sawtooth', from: 880, to: 520, startSec: 0.34, durSec: 0.28, gain: 0.16 },
  ],
  // Kristall: sanfter Dreiklang aus Dreieckswellen.
  crystal: [
    { type: 'triangle', from: 1568, startSec: 0, durSec: 0.9, gain: 0.3 },
    { type: 'triangle', from: 2093, startSec: 0.08, durSec: 0.8, gain: 0.2 },
    { type: 'triangle', from: 2637, startSec: 0.16, durSec: 0.7, gain: 0.12 },
  ],
};

/** Spielt einen Ton im übergebenen Audio-Kontext ab. */
export function playTone(ctx: AudioContext, id: ToneId): void {
  const t0 = ctx.currentTime + 0.01;
  for (const n of TONE_NOTES[id]) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = n.type;
    const start = t0 + n.startSec;
    const end = start + n.durSec;
    osc.frequency.setValueAtTime(n.from, start);
    if (n.to !== undefined) osc.frequency.exponentialRampToValueAtTime(n.to, end);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(n.gain, start + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  }
}
