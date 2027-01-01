import type { ToneId } from './sound-prefs';

/**
 * Warntöne, im Browser erzeugt (M8-T T1, ADR 0010): übernommen von der Probe-Seite, die der Nutzer angehört hat.
 * Keine Audiodateien, keine Originalklänge des Spiels. Jeder Ton läuft über einen Kompressor und einen Hall.
 */
export interface Bus {
  readonly ctx: AudioContext;
  readonly master: AudioNode;
  readonly reverb: AudioNode;
}

const buses = new WeakMap<AudioContext, Bus>();

/** Rauschen mit abfallender Hüllkurve – Hall-Impuls bzw. (Abfall 0) weißes Rauschen. */
function noiseBuffer(ctx: AudioContext, sec: number, decay: number): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * sec));
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function bus(ctx: AudioContext): Bus {
  let b = buses.get(ctx);
  if (!b) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    const master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(comp).connect(ctx.destination);
    const reverb = ctx.createConvolver();
    reverb.buffer = noiseBuffer(ctx, 2.8, 2.6);
    const wet = ctx.createGain();
    wet.gain.value = 0.45;
    reverb.connect(wet).connect(master);
    b = { ctx, master, reverb };
    buses.set(ctx, b);
  }
  return b;
}

/** Hüllkurve: Anschlag `a`, Spitze `peak`, Ausklang `d` (Sekunden ab `t`). */
function env(g: GainNode, t: number, a: number, peak: number, d: number): void {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

/** Trocken in den Master, ein Anteil `send` in den Hall. */
function out(b: Bus, node: AudioNode, send = 0.6): void {
  node.connect(b.master);
  const s = b.ctx.createGain();
  s.gain.value = send;
  node.connect(s).connect(b.reverb);
}

interface Voice {
  type?: OscillatorType;
  f: number;
  fTo?: number;
  t: number;
  a?: number;
  d?: number;
  gain?: number;
  lp?: number;
  lpTo?: number;
  detune?: number;
  send?: number;
  vib?: number;
}

function voice(b: Bus, v: Voice): void {
  const { ctx } = b;
  const { type = 'sine', f, fTo, t, a = 0.01, d = 0.8, gain = 0.3, lp, lpTo, detune = 0, send, vib } = v;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.detune.value = detune;
  const end = t + a + d + 0.05;
  if (vib) {
    const l = ctx.createOscillator();
    const lg = ctx.createGain();
    l.frequency.value = vib;
    lg.gain.value = 12;
    l.connect(lg).connect(o.detune);
    l.start(t);
    l.stop(end);
  }
  o.frequency.setValueAtTime(f, t);
  if (fTo) o.frequency.exponentialRampToValueAtTime(fTo, t + a + d);
  let node: AudioNode = o;
  if (lp) {
    const fl = ctx.createBiquadFilter();
    fl.type = 'lowpass';
    fl.Q.value = 0.7;
    fl.frequency.setValueAtTime(lp, t);
    if (lpTo) fl.frequency.exponentialRampToValueAtTime(lpTo, t + a + d * 0.3);
    node.connect(fl);
    node = fl;
  }
  node.connect(g);
  env(g, t, a, gain, d);
  out(b, g, send);
  o.start(t);
  o.stop(end);
}

/** FM-Glocke: Träger `f`, Modulator `f·ratio`, Modulationsindex fällt ab (metallischer Anschlag → weicher Ausklang). */
function bell(b: Bus, { f, ratio = 1.4, index = 3, t, d = 1.6, gain = 0.25, send = 0.7 }: { f: number; ratio?: number; index?: number; t: number; d?: number; gain?: number; send?: number }): void {
  const { ctx } = b;
  const car = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const mg = ctx.createGain();
  const g = ctx.createGain();
  car.frequency.value = f;
  mod.frequency.value = f * ratio;
  mg.gain.setValueAtTime(f * index, t);
  mg.gain.exponentialRampToValueAtTime(f * 0.05, t + d);
  mod.connect(mg).connect(car.frequency);
  car.connect(g);
  env(g, t, 0.005, gain, d);
  out(b, g, send);
  car.start(t);
  mod.start(t);
  car.stop(t + d + 0.1);
  mod.stop(t + d + 0.1);
}

/** Bandpass-gefiltertes Rauschen, das von `from` nach `to` gleitet. */
function noise(b: Bus, { t, d, from, to, gain = 0.2, q = 6, send = 0.5 }: { t: number; d: number; from: number; to: number; gain?: number; q?: number; send?: number }): void {
  const { ctx } = b;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, d + 0.1, 0);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = q;
  bp.frequency.setValueAtTime(from, t);
  bp.frequency.exponentialRampToValueAtTime(to, t + d);
  const g = ctx.createGain();
  env(g, t, d * 0.6, gain, d * 0.4);
  src.connect(bp).connect(g);
  out(b, g, send);
  src.start(t);
  src.stop(t + d + 0.1);
}

/** Chorstimme: Sägezahn durch drei Formantfilter (Vokal „a“) mit leichtem Vibrato. */
function formant(b: Bus, { f, t, a, d, gain, detune = 0 }: { f: number; t: number; a: number; d: number; gain: number; detune?: number }): void {
  const { ctx } = b;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const sum = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.value = f;
  o.detune.value = detune;
  const vib = ctx.createOscillator();
  const vg = ctx.createGain();
  vib.frequency.value = 5;
  vg.gain.value = 8;
  vib.connect(vg).connect(o.detune);
  for (const [fr, amp] of [[800, 1], [1150, 0.5], [2900, 0.25]] as const) {
    const bp = ctx.createBiquadFilter();
    const ga = ctx.createGain();
    bp.type = 'bandpass';
    bp.frequency.value = fr;
    bp.Q.value = 8;
    ga.gain.value = amp;
    o.connect(bp).connect(ga).connect(sum);
  }
  sum.connect(g);
  env(g, t, a, gain * 3, d);
  out(b, g, 0.9);
  const end = t + a + d + 0.05;
  o.start(t);
  vib.start(t);
  o.stop(end);
  vib.stop(end);
}

/** Die 18 Töne; `t` = Startzeit im Audio-Kontext. */
export const TONE_DESIGNS: Record<ToneId, (b: Bus, t: number) => void> = {
  bridge(b, t) {
    bell(b, { f: 659, ratio: 3.5, index: 1.2, t, d: 1.4, gain: 0.22 });
    bell(b, { f: 494, ratio: 3.5, index: 1.2, t: t + 0.22, d: 1.6, gain: 0.22 });
  },
  holo(b, t) {
    [392, 494, 587].forEach((f, i) => {
      for (const det of [-6, 6]) voice(b, { type: 'triangle', f, t: t + i * 0.14, a: 0.02, d: 0.5, gain: 0.1, detune: det, lp: 2600, send: 0.6 });
    });
  },
  council(b, t) {
    bell(b, { f: 196, ratio: 1.4, index: 2.2, t, d: 2.2, gain: 0.3, send: 0.85 });
    bell(b, { f: 147, ratio: 1.4, index: 2.2, t: t + 0.55, d: 2.4, gain: 0.3, send: 0.85 });
    for (const f of [294, 370, 440]) voice(b, { f, t, a: 0.5, d: 1.6, gain: 0.035, vib: 4, send: 1 });
  },
  throne(b, t) {
    for (const [f, dt] of [[262, 0], [392, 0], [523, 0.32], [659, 0.32]] as const) {
      for (const det of [-7, 7]) voice(b, { type: 'sawtooth', f, t: t + dt, a: 0.06, d: dt ? 0.9 : 0.3, gain: 0.055, lp: 1300, detune: det, send: 0.6 });
    }
  },
  archive(b, t) {
    [1568, 1319, 1175, 988].forEach((f, i) => bell(b, { f, ratio: 4, index: 0.5, t: t + i * 0.13, d: 0.9, gain: 0.13, send: 0.7 }));
  },
  wormhole(b, t) {
    bell(b, { f: 440, ratio: 2.76, index: 1.6, t, d: 1.4, gain: 0.2, send: 0.8 });
    for (const det of [-12, 12]) voice(b, { type: 'triangle', f: 660, fTo: 1320, t: t + 0.05, a: 0.4, d: 0.8, gain: 0.05, detune: det, lp: 3000, send: 0.9 });
  },
  naalu(b, t) {
    for (const [f, dt] of [[880, 0], [1175, 0.35]] as const) {
      voice(b, { f, t: t + dt, a: 0.08, d: 1.0, gain: 0.14, vib: 5, send: 0.8 });
      voice(b, { f: f * 2, t: t + dt, a: 0.08, d: 0.7, gain: 0.03, vib: 5, send: 0.9 });
    }
  },
  hacan(b, t) {
    [523, 659, 784].forEach((f, i) => {
      voice(b, { f, t: t + i * 0.16, a: 0.004, d: 0.45, gain: 0.26, send: 0.35 });
      voice(b, { f: f * 4, t: t + i * 0.16, a: 0.002, d: 0.08, gain: 0.05, send: 0.2 });
    });
  },
  drum(b, t) {
    [0, 0.32].forEach((dt, i) => {
      voice(b, { f: 120, fTo: 45, t: t + dt, a: 0.004, d: 0.6, gain: i ? 0.55 : 0.45, send: 0.5 });
      noise(b, { t: t + dt, d: 0.09, from: 700, to: 200, gain: 0.25, q: 1, send: 0.4 });
    });
  },
  brass(b, t) {
    for (const f of [131, 196, 262, 330, 392]) {
      for (const det of [-8, 8]) voice(b, { type: 'sawtooth', f, t, a: 0.12, d: 1.1, gain: 0.045, lp: 500, lpTo: 2600, detune: det, send: 0.6 });
    }
  },
  choir(b, t) {
    for (const f of [220, 277, 330, 440]) for (const det of [-10, 0, 10]) formant(b, { f, t, a: 0.25, d: 1.2, gain: 0.05, detune: det });
  },
  alert(b, t) {
    for (const dt of [0, 0.45]) voice(b, { f: 420, fTo: 900, t: t + dt, a: 0.03, d: 0.34, gain: 0.22, lp: 1800, send: 0.5 });
  },
  reactor(b, t) {
    for (const dt of [0, 0.28, 0.56]) {
      voice(b, { f: 55, t: t + dt, a: 0.02, d: 0.24, gain: 0.6, send: 0.2 });
      voice(b, { type: 'sawtooth', f: 110, t: t + dt, a: 0.02, d: 0.2, gain: 0.05, lp: 400, send: 0.3 });
    }
  },
  jump(b, t) {
    noise(b, { t, d: 0.75, from: 200, to: 4500, gain: 0.3, q: 3, send: 0.6 });
    voice(b, { f: 70, fTo: 35, t: t + 0.74, a: 0.005, d: 0.8, gain: 0.6, send: 0.6 });
  },
  transponder(b, t) {
    for (const [dt, d] of [[0, 0.07], [0.14, 0.07], [0.28, 0.32]] as const) {
      voice(b, { type: 'triangle', f: 988, t: t + dt, a: 0.005, d, gain: 0.16, lp: 2500, send: 0.8 });
    }
  },
  relic(b, t) {
    for (const f of [98, 98.6, 147]) voice(b, { type: 'sawtooth', f, t, a: 0.6, d: 0.6, gain: 0.06, lp: 380, lpTo: 900, send: 0.7 });
    bell(b, { f: 1318, ratio: 2.4, index: 1, t: t + 0.6, d: 1.2, gain: 0.12, send: 0.9 });
  },
  nekro(b, t) {
    [660, 990, 495, 1320, 742, 990].forEach((f, i) =>
      voice(b, { type: 'square', f, t: t + i * 0.065, a: 0.003, d: 0.05, gain: 0.07, lp: 2200, send: 0.3 }),
    );
    voice(b, { type: 'square', f: 330, t: t + 0.42, a: 0.003, d: 0.3, gain: 0.06, lp: 1200, send: 0.5 });
  },
  fracture(b, t) {
    for (const [f, dt] of [[311, 0], [440, 0.05]] as const) {
      for (const det of [-15, 15]) voice(b, { type: 'sawtooth', f, fTo: f * 0.7, t: t + dt, a: 0.05, d: 1.1, gain: 0.05, lp: 1100, detune: det, send: 0.9 });
    }
  },
};

/** Spielt einen Ton im übergebenen Audio-Kontext ab. */
export function playTone(ctx: AudioContext, id: ToneId): void {
  TONE_DESIGNS[id](bus(ctx), ctx.currentTime + 0.03);
}
