import { describe, expect, it } from 'vitest';
import { createGame } from './game';
import { parseSavedGame, SAVE_FORMAT, SAVE_VERSION } from './persist';
import { createHistory } from './history';
import { setupFor, TEST_CONFIG, unwrap } from './test-utils';

/** M8-B: Startbank je Spieler (Ausnahme von Anker 5 nur für die Startbank). */
describe('Individuelle Startbank (M8-B B4, B5)', () => {
  it('Spieler mit eigener Startbank beginnen damit, die übrigen mit der Einstellung', () => {
    const g = unwrap(createGame(setupFor(4, { startBankSec: { p2: 2100, p4: 0 } }), TEST_CONFIG, 0));
    expect(g.players.map((p) => p.bankMs)).toEqual([1_800_000, 2_100_000, 1_800_000, 0]);
  });

  it('Tiefststand der Bank beginnt je Spieler bei seiner Startbank (Statistik)', () => {
    const g = unwrap(createGame(setupFor(3, { startBankSec: { p3: 905 } }), TEST_CONFIG, 0));
    expect(g.stats.minBankMs).toEqual({ p1: 1_800_000, p2: 1_800_000, p3: 905_000 });
  });

  it('Zugzeit, Obergrenze und Gutschrift bleiben für alle gleich (eine Konfiguration)', () => {
    const g = unwrap(createGame(setupFor(3, { startBankSec: { p1: 60 } }), TEST_CONFIG, 0));
    expect(g.config).toEqual({ ...TEST_CONFIG, warnAtSec: [...TEST_CONFIG.warnAtSec] });
  });

  it.each([
    ['negativ', { p1: -1 }],
    ['über 3:00:00', { p1: 10_801 }],
    ['Bruchteil', { p1: 1.5 }],
    ['unbekannter Spieler', { p9: 60 }],
  ])('ungültige Startbank (%s) → INVALID_SETUP', (_, startBankSec) => {
    const r = createGame(setupFor(3, { startBankSec }), TEST_CONFIG, 0);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error.code).toBe('INVALID_SETUP');
  });

  it('3:00:00 und 0:00 sind erlaubt (Grenzen)', () => {
    expect(createGame(setupFor(3, { startBankSec: { p1: 10_800, p2: 0 } }), TEST_CONFIG, 0).ok).toBe(true);
  });

  it('Spielstand mit unterschiedlichen Bänken übersteht Speichern und Laden', () => {
    const g = unwrap(createGame(setupFor(3, { startBankSec: { p2: 2345 } }), TEST_CONFIG, 0));
    const saved = { format: SAVE_FORMAT, version: SAVE_VERSION, id: 'g-1', createdAt: 0, updatedAt: 0, history: createHistory(g) };
    const r = parseSavedGame(JSON.parse(JSON.stringify(saved)));
    expect(r.ok && r.value.history.entries[0]!.state.players[1]!.bankMs).toBe(2_345_000);
  });
});
