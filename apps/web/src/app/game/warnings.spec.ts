import { TestBed } from '@angular/core/testing';
import { SoundPrefs } from '../core/sound-prefs';
import { Ticker } from '../core/ticker';
import { TonePlayer } from '../core/tone-player';
import { fakeClock, gameProviders, startGame } from './game-test-helpers';
import type { GameSession } from './game-session';
import { Warnings } from './warnings';

/** M8 W2, W3, W5: Töne nur beim Überschreiten bei durchgehend laufender Uhr, einmal je Schwelle. */
describe('Warnings: Töne (M8)', () => {
  let play: ReturnType<typeof vi.fn>;
  let session: GameSession;

  /** Lässt die Testuhr in 250-ms-Takten bis `toMs` laufen (wie der Ticker). */
  function run(toMs: number) {
    const ticker = TestBed.inject(Ticker);
    while (fakeClock.now < toMs) {
      fakeClock.now = Math.min(toMs, fakeClock.now + 250);
      ticker.refresh();
      TestBed.tick();
    }
  }
  function jump(toMs: number) {
    fakeClock.now = toMs;
    TestBed.inject(Ticker).refresh();
    TestBed.tick();
  }

  beforeEach(() => {
    localStorage.clear();
    play = vi.fn();
    TestBed.configureTestingModule({ providers: [...gameProviders(), { provide: TonePlayer, useValue: { play } }] });
    session = startGame(); // Wahl von Anna ab 0 (5:00)
  });

  it('Strategie-Wahl: Ton bei 0:30 und bei Ablauf, je einmal; mit dem gewählten Ton (W2)', () => {
    TestBed.inject(SoundPrefs).setTone('comm');
    TestBed.inject(Warnings);
    run(269_750);
    expect(play).not.toHaveBeenCalled();
    run(270_000);
    expect(play).toHaveBeenCalledTimes(1);
    expect(play).toHaveBeenLastCalledWith('comm');
    run(300_000);
    expect(play).toHaveBeenCalledTimes(1);
    run(300_250);
    expect(play).toHaveBeenCalledTimes(2);
    run(400_000);
    expect(play).toHaveBeenCalledTimes(2);
  });

  it('pulsiert ab 1:00 Restzeit (W1)', () => {
    const w = TestBed.inject(Warnings);
    run(239_750);
    expect(w.pulse()).toBeNull();
    run(240_000);
    expect(w.pulse()).toBe('player');
  });

  it('stumm: kein Ton, Pulsieren bleibt (W5)', () => {
    TestBed.inject(SoundPrefs).setEnabled(false);
    const w = TestBed.inject(Warnings);
    run(301_000);
    expect(play).not.toHaveBeenCalled();
    expect(w.pulse()).toBe('player');
  });

  it('kein nachgeholter Ton beim Öffnen/Neuladen jenseits der Schwelle (W3)', () => {
    jump(280_000);
    TestBed.inject(Warnings);
    run(285_000);
    expect(play).not.toHaveBeenCalled();
  });

  it('Zeitsprung (App im Hintergrund) → kein nachgeholter Ton (W3)', () => {
    TestBed.inject(Warnings);
    run(260_000);
    jump(280_000);
    expect(play).not.toHaveBeenCalled();
  });

  it('Undo zurück hinter eine Schwelle → kein erneuter Ton (W3)', () => {
    TestBed.inject(Warnings);
    run(280_000); // Ton bei 0:30
    session.dispatch({ type: 'pickCard', card: 1 });
    run(285_000);
    session.undo(); // Anna wieder dran, Restzeit 0:20
    run(290_000);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('Pause: kein Ton; nach dem Fortsetzen nur echte Überschreitungen (W3)', () => {
    TestBed.inject(Warnings);
    run(260_000);
    session.dispatch({ type: 'pause' });
    run(400_000);
    expect(play).not.toHaveBeenCalled();
    session.dispatch({ type: 'resume' });
    run(410_250); // Restzeit von 0:40 auf unter 0:30
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('„Eingriffe“ offen: kein Ton (W3)', () => {
    TestBed.inject(Warnings);
    run(260_000);
    session.hold();
    run(400_000);
    expect(play).not.toHaveBeenCalled();
    session.release();
    run(401_000);
    expect(play).not.toHaveBeenCalled(); // Restzeit nach dem Schließen wieder 0:40 → 0:39
  });
});
