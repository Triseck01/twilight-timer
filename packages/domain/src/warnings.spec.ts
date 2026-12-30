import { describe, expect, it } from 'vitest';
import { newGame, pickAll, play, TEST_CONFIG } from './test-utils';
import type { GameState } from './types';
import { clockWarning } from './warnings';

/**
 * M8 W1–W3, W6: Warnschwellen rein aus Zustand und Zeit.
 * `pulse` = was pulsiert; `passed` = Zahl der bereits überschrittenen Ton-Schwellen (steigt nur, solange die Uhr läuft).
 */
const at = (s: GameState, ms: number) => clockWarning(s, ms);

/** 5 Spieler bis zur Agenda-Einleitung 1 (Agenda aktiv), endet bei t = 100 000. */
function toIntro(): GameState {
  let s = pickAll(newGame(5), [5, 1, 8, 4, 2]);
  let t = 10_000;
  for (let i = 0; i < 40 && s.phase === 'action'; i++) {
    const step = s.step;
    t += 100;
    if (step.kind === 'secondary') s = play(s, { type: 'secondaryDone', atMs: t });
    else if (step.kind === 'turn' && step.strategyCard !== null) s = play(s, { type: 'primaryDone', atMs: t });
    else if (step.kind === 'turn') {
      const unused = s.cards.find((c) => c.ownerId === step.playerId && !c.used);
      s = play(s, unused ? { type: 'useCard', card: unused.number, atMs: t } : { type: 'pass', atMs: t });
    } else if (step.kind === 'agendaQuestion') s = play(s, { type: 'answerAgenda', active: true, atMs: t });
  }
  return play(s, { type: 'statusDone', atMs: 100_000 });
}

describe('Warnungen: Strategie-Wahl (5:00) – pulsiert ab 1:00, Ton bei 0:30 und 0:00', () => {
  const s = newGame(5); // Wahl von p1 ab 0
  it.each([
    [0, null, 0],
    [239_999, null, 0],
    [240_000, 'player', 0],
    [269_999, 'player', 0],
    [270_000, 'player', 1],
    [300_000, 'player', 1], // genau 0:00 – noch nicht abgelaufen
    [300_001, 'player', 2], // rot
    [900_000, 'player', 2],
  ])('t = %i → pulse %s, passed %i', (ms, pulse, passed) => {
    expect(at(s, ms)).toEqual({ pulse, passed });
  });
});

describe('Warnungen: Aktionsphase – Zugzeit, danach Bank', () => {
  const s = pickAll(newGame(5), [5, 1, 8, 3, 2]); // Zug von p2 ab 5 000, Zugzeit 1:30, Bank 30:00
  const after = (ms: number) => 5_000 + ms;
  it.each([
    ['Zugbeginn', 0, null, 0],
    ['Zugzeit 0:31', 59_000, null, 0],
    ['Zugzeit 0:30 → pulsiert', 60_000, 'player', 0],
    ['Zugzeit 0:05 → Ton', 85_000, 'player', 1],
    ['Zugzeit abgelaufen, Bank 30:00 → kein Pulsieren', 90_001, null, 1],
    ['Bank 10:00 → Ton', 90_000 + 1_200_000, null, 2],
    ['Bank 5:00 → pulsiert + Ton', 90_000 + 1_500_000, 'player', 3],
    ['Bank 3:00 → Ton', 90_000 + 1_620_000, 'player', 4],
    ['Bank 1:00 → Ton', 90_000 + 1_740_000, 'player', 5],
    ['Bank genau 0:00', 90_000 + 1_800_000, 'player', 5],
    ['Bank leer (rot) → Ton', 90_000 + 1_800_001, 'player', 6],
  ])('%s', (_, ms, pulse, passed) => {
    expect(at(s, after(ms))).toEqual({ pulse, passed });
  });

  it('Bank schon unter 5:00 bei Zugbeginn: diese Schwellen zählen als überschritten, Pulsieren erst nach der Zugzeit', () => {
    const low = pickAll(newGame(5, { startBankSec: { p2: 240 } }), [5, 1, 8, 3, 2]);
    expect(at(low, after(0))).toEqual({ pulse: null, passed: 2 }); // 10:00 und 5:00 lagen schon vorher
    expect(at(low, after(60_000))).toEqual({ pulse: 'player', passed: 2 }); // Zugzeit 0:30
    expect(at(low, after(85_000))).toEqual({ pulse: 'player', passed: 3 }); // Zugzeit 0:05
    expect(at(low, after(90_001))).toEqual({ pulse: 'player', passed: 3 }); // Bank sinkt, unter 5:00
    expect(at(low, after(90_000 + 60_000))).toEqual({ pulse: 'player', passed: 4 }); // Bank 3:00
  });
});

describe('Warnungen: Agenda', () => {
  const discussion = play(toIntro(), { type: 'agendaRead', atMs: 101_000 }, { type: 'windowClose', atMs: 102_000 }); // 8:00 ab 102 000
  const vote = play(discussion, { type: 'discussionDone', atMs: 110_000 }, { type: 'windowClose', atMs: 111_000 }); // 2:00 ab 111 000

  it.each([
    [102_000 + 359_999, null, 0],
    [102_000 + 360_000, 'panel', 0], // noch 2:00 → ganzes Feld
    [102_000 + 450_000, 'panel', 1], // 0:30
    [102_000 + 480_001, 'panel', 2], // abgelaufen
  ])('Diskussion t = %i → pulse %s, passed %i', (ms, pulse, passed) => {
    expect(at(discussion, ms)).toEqual({ pulse, passed });
  });

  it.each([
    [111_000 + 59_999, null, 0],
    [111_000 + 60_000, 'player', 0], // noch 1:00
    [111_000 + 90_000, 'player', 1], // 0:30
    [111_000 + 120_001, 'player', 2], // abgelaufen
  ])('Stimme t = %i → pulse %s, passed %i', (ms, pulse, passed) => {
    expect(at(vote, ms)).toEqual({ pulse, passed });
  });

  it('Fragerunde (Fenster „Sobald“) und Ergebnis abhandeln: keine Warnung', () => {
    const window = play(toIntro(), { type: 'agendaRead', atMs: 101_000 });
    expect(at(window, 10_000_000)).toEqual({ pulse: null, passed: 0 });
  });
});

describe('Warnungen: keine während Ankündigung, Pause, Sekundärphase (W3)', () => {
  it('Ankündigung läuft → nichts, auch wenn die Wahlzeit später knapp wäre', () => {
    const s = newGame(5, {}, { ...TEST_CONFIG, announceSec: 8 });
    expect(at(s, 7_999)).toEqual({ pulse: null, passed: 0 });
  });

  it('pausiert → kein Pulsieren; Schwellen bleiben auf dem Stand der Pause', () => {
    const s = play(newGame(5), { type: 'pause', atMs: 280_000 });
    expect(at(s, 1_000_000)).toEqual({ pulse: null, passed: 1 });
  });

  it('Sekundärphase → nichts', () => {
    let s = pickAll(newGame(5), [5, 1, 8, 3, 2]);
    s = play(s, { type: 'useCard', card: 1, atMs: 6_000 }, { type: 'primaryDone', atMs: 7_000 });
    expect(s.step.kind).toBe('secondary');
    expect(at(s, 10_000_000)).toEqual({ pulse: null, passed: 0 });
  });
});
