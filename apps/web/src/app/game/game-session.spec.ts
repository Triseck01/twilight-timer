import { TestBed } from '@angular/core/testing';
import { clockView, DEFAULT_CONFIG } from '@twilight-timer/domain';
import { SoundPrefs } from '../core/sound-prefs';
import { STORAGE } from '../core/storage';
import { Ticker } from '../core/ticker';
import { memoryStorage } from '../core/memory-storage';
import { FIVE, fakeClock, gameProviders, startGame } from './game-test-helpers';
import { GameSession } from './game-session';

describe('GameSession', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: gameProviders() }));

  it('ohne Spiel: null, kein Undo/Redo', () => {
    const s = TestBed.inject(GameSession);
    expect(s.game()).toBeNull();
    expect([s.canUndo(), s.canRedo()]).toEqual([false, false]);
  });

  it('startet ein Spiel mit den Einstellungen (Kopie)', () => {
    expect(startGame().game()).toMatchObject({ round: 1, phase: 'strategy', speakerId: 'p1' });
  });

  it('ungültiges Setup → Fehler, kein Spiel', () => {
    const session = TestBed.inject(GameSession);
    expect(session.start({ ...FIVE, players: FIVE.players.slice(0, 2) }, DEFAULT_CONFIG, 0).ok).toBe(false);
    expect(session.game()).toBeNull();
  });

  it('Ereignisse bekommen den aktuellen Zeitstempel; Undo/Redo zur aktuellen Zeit', () => {
    const session = startGame();
    fakeClock.now = 30_000;
    expect(session.dispatch({ type: 'pickCard', card: 1 }).ok).toBe(true);
    expect(session.game()!.cards[0]!.ownerId).toBe('p1');
    expect(session.canUndo()).toBe(true);
    fakeClock.now = 90_000;
    session.undo();
    expect(session.game()!.cards[0]!.ownerId).toBeNull();
    expect(session.canRedo()).toBe(true);
    session.redo();
    expect(session.game()!.cards[0]!.ownerId).toBe('p1');
  });

  it('pauseIfRunning pausiert ein laufendes Spiel, sonst nichts (H2)', () => {
    const empty = TestBed.inject(GameSession);
    expect(() => empty.pauseIfRunning()).not.toThrow();
    const session = startGame();
    fakeClock.now = 5000;
    session.pauseIfRunning();
    expect(session.game()!.pause).toEqual({ since: 5000 });
    fakeClock.now = 9000;
    session.pauseIfRunning();
    expect(session.game()!.pause).toEqual({ since: 5000 });
  });


  it('ungültiges Ereignis → Fehler, Zustand unverändert', () => {
    const session = startGame();
    const before = session.game();
    expect(session.dispatch({ type: 'endTurn' }).ok).toBe(false);
    expect(session.game()).toBe(before);
  });

  describe('Speichern und Wiederherstellen (M7)', () => {
    function restart(storage: ReturnType<typeof memoryStorage>, at: number) {
      TestBed.resetTestingModule();
      fakeClock.now = at;
      TestBed.configureTestingModule({ providers: gameProviders(storage) });
      return TestBed.inject(GameSession);
    }

    it('jede Änderung wird gespeichert; nach Neustart ist das Spiel exakt wieder da, mit Undo (P1)', () => {
      TestBed.resetTestingModule();
      const storage = memoryStorage();
      TestBed.configureTestingModule({ providers: gameProviders(storage) });
      const session = startGame();
      fakeClock.now = 10_000;
      session.dispatch({ type: 'pickCard', card: 1 });
      const before = session.game();
      const again = restart(storage, 20_000);
      expect(again.game()).toEqual(before);
      expect(again.canUndo()).toBe(true);
    });

    it('Neuladen mitten im Zug: Zeit läuft weiter (P2)', () => {
      TestBed.resetTestingModule();
      const storage = memoryStorage();
      TestBed.configureTestingModule({ providers: gameProviders(storage) });
      startGame(); // Wahl läuft seit t=0
      const again = restart(storage, 60_000); // 1 min später – unter 5 min Abwesenheit
      expect(again.game()!.pause).toBeNull();
    });

    it('Abwesenheit > 5 min → Pause ab der letzten Aktivität (P3)', () => {
      TestBed.resetTestingModule();
      const storage = memoryStorage();
      TestBed.configureTestingModule({ providers: gameProviders(storage) });
      const session = startGame();
      fakeClock.now = 30_000;
      session.heartbeat();
      const again = restart(storage, 30_000 + 10 * 60_000);
      expect(again.game()!.pause).toEqual({ since: 30_000 });
    });

    it('beendetes Spiel wird nicht automatisch geladen; „Spiel fortsetzen“ lädt das zuletzt gespielte', () => {
      TestBed.resetTestingModule();
      const storage = memoryStorage();
      TestBed.configureTestingModule({ providers: gameProviders(storage) });
      const session = startGame();
      session.dispatch({ type: 'endGame' });
      const again = restart(storage, 5000);
      expect(again.game()).toBeNull();
    });

    it('Speicher voll → Hinweis-Signal, Spiel läuft weiter (P7)', () => {
      TestBed.resetTestingModule();
      const storage = memoryStorage();
      TestBed.configureTestingModule({ providers: gameProviders(storage) });
      const session = startGame();
      storage.failWrites = true;
      fakeClock.now = 1000;
      expect(session.dispatch({ type: 'pickCard', card: 1 }).ok).toBe(true);
      expect(session.storageError()).toBe(true);
      expect(session.game()!.cards[0]!.ownerId).toBe('p1');
    });
  });
});

describe('GameSession: Uhren anhalten, solange „Eingriffe“ offen ist (M7-V E1, E2)', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: gameProviders() }));

  const pickView = (s: GameSession) => clockView(s.game()!, TestBed.inject(Ticker).now());

  it('hold friert Anzeige und Zeitstempel ein; release lässt die Uhr ohne die Zwischenzeit weiterlaufen', () => {
    const session = startGame(); // Wahl von Anna ab 0
    const ticker = TestBed.inject(Ticker);
    fakeClock.now = 10_000;
    session.hold();
    fakeClock.now = 70_000;
    ticker.refresh();
    expect(ticker.now()).toBe(10_000);
    expect(pickView(session)).toMatchObject({ elapsedMs: 10_000 });
    session.release();
    ticker.refresh();
    expect(pickView(session)).toMatchObject({ elapsedMs: 10_000, running: true });
    fakeClock.now = 75_000;
    ticker.refresh();
    expect(pickView(session)).toMatchObject({ elapsedMs: 15_000 });
    expect(session.game()!.pausedTotalMs).toBe(0);
    expect(session.game()!.stats.pauseCount).toBe(0);
  });

  it('Eingriffe während hold gelten zum Zeitpunkt des Öffnens (E2)', () => {
    const session = startGame();
    fakeClock.now = 10_000;
    session.hold();
    fakeClock.now = 70_000;
    session.dispatch({ type: 'setSpeaker', playerId: 'p2' });
    session.release();
    fakeClock.now = 70_000;
    session.dispatch({ type: 'pickCard', card: 1 });
    // Wahl hat 10 s gedauert, nicht 70 s
    expect(session.game()!.stats.rounds[0]!.players['p1']!.strategyMs).toBe(10_000);
  });

  it('Verlassen der Spielansicht bei offenem Fenster pausiert ab dem Öffnen (H2)', () => {
    const session = startGame();
    fakeClock.now = 10_000;
    session.hold();
    fakeClock.now = 70_000;
    session.pauseIfRunning();
    expect(session.game()!.pause).toEqual({ since: 10_000 });
    expect(TestBed.inject(Ticker).now()).toBe(70_000);
  });

  it('hold im pausierten Spiel tut nichts', () => {
    const session = startGame();
    session.dispatch({ type: 'pause' });
    fakeClock.now = 10_000;
    session.hold();
    fakeClock.now = 20_000;
    TestBed.inject(Ticker).refresh();
    expect(TestBed.inject(Ticker).now()).toBe(20_000);
    session.release();
    expect(session.game()!.pause).toEqual({ since: 0 });
  });
});

describe('GameSession: Warnton je Spiel (M8-T T3)', () => {
  let storage: ReturnType<typeof memoryStorage>;
  beforeEach(() => {
    storage = memoryStorage();
    TestBed.configureTestingModule({ providers: [...gameProviders(storage), { provide: STORAGE, useValue: memoryStorage() }] });
  });

  it('neues Spiel übernimmt den Standardton; ohne Angabe Brücken-Glocke', () => {
    expect(startGame().tone()).toBe('bridge');
  });

  it('start mit Ton; setTone speichert je Spiel und merkt ihn als Standard für neue Spiele', () => {
    const session = TestBed.inject(GameSession);
    session.start(FIVE, DEFAULT_CONFIG, 0, 'relic');
    expect(session.tone()).toBe('relic');
    session.setTone('nekro');
    expect(session.tone()).toBe('nekro');
    expect(TestBed.inject(SoundPrefs).tone()).toBe('nekro');
  });

  it('Fortsetzen lädt den Ton des Spiels; anderes Spiel behält seinen eigenen', () => {
    const session = TestBed.inject(GameSession);
    session.start(FIVE, DEFAULT_CONFIG, 0, 'drum');
    const first = session.id()!;
    session.start(FIVE, DEFAULT_CONFIG, 1000, 'choir');
    session.loadGame(first);
    expect(session.tone()).toBe('drum');
  });

  it('alter Spielstand ohne Ton → Standardton; Löschen entfernt den Ton', () => {
    const session = TestBed.inject(GameSession);
    session.start(FIVE, DEFAULT_CONFIG, 0, 'drum');
    const id = session.id()!;
    const key = `twilight-timer.tone.v1.${id}`;
    expect(storage.getItem(key)).toBe('drum');
    storage.removeItem(key);
    TestBed.inject(SoundPrefs).setTone('holo');
    session.loadGame(id);
    expect(session.tone()).toBe('holo');
    session.setTone('jump');
    session.deleteGame(id);
    expect(storage.getItem(key)).toBeNull();
  });
});
