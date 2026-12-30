import {
  addPlayer,
  emptyDraft,
  maxPlayers,
  movePlayer,
  removePlayer,
  resetBankOverrides,
  setBankOverride,
  setPlayer,
  setVariant,
  step2Problems,
  toSetup,
  type Draft,
} from './new-game-draft';

function filled(n: number): Draft {
  const colors = ['black', 'red', 'blue', 'green', 'gold', 'purple', 'neon-orange', 'neon-pink'];
  const factions = ['sol', 'hacan', 'letnev', 'xxcha', 'jol-nar', 'mentak', 'arborec', 'yin'];
  let d = emptyDraft();
  while (d.players.length < n) d = addPlayer(d);
  d.players.forEach((p, i) => (d = setPlayer(d, p.key, { name: `Name ${i + 1}`, color: colors[i]!, factionId: factions[i]! })));
  return d;
}

describe('Entwurf „Neues Spiel“', () => {
  it('beginnt mit 3 leeren Spielern und Standard-Varianten (PoK an, Handelswaren an)', () => {
    const d = emptyDraft();
    expect(d.players).toHaveLength(3);
    expect(d.players.every((p) => p.name === '' && p.color === null && p.factionId === null)).toBe(true);
    expect(d.variants).toEqual({ pok: true, thundersEdge: false, discordantStars: false, monuments: false, tradeGoods: true });
  });

  it('höchstens 8 Spieler mit PoK, 6 ohne; mindestens 3', () => {
    expect(maxPlayers(emptyDraft())).toBe(8);
    expect(maxPlayers(setVariant(emptyDraft(), 'pok', false))).toBe(6);
    let d = emptyDraft();
    for (let i = 0; i < 10; i++) d = addPlayer(d);
    expect(d.players).toHaveLength(8);
    for (let i = 0; i < 10; i++) d = removePlayer(d, d.players[0]!.key);
    expect(d.players).toHaveLength(3);
  });

  it('Pfeile verschieben in der Sitzreihenfolge (ohne über den Rand)', () => {
    let d = filled(3);
    const [a, b, c] = d.players.map((p) => p.key);
    d = movePlayer(d, c!, -1);
    expect(d.players.map((p) => p.key)).toEqual([a, c, b]);
    d = movePlayer(d, a!, -1);
    expect(d.players.map((p) => p.key)).toEqual([a, c, b]);
    d = movePlayer(d, b!, 1);
    expect(d.players.map((p) => p.key)).toEqual([a, c, b]);
  });

  it('vollständig ausgefüllt → keine Probleme', () => {
    expect(step2Problems(filled(5))).toEqual([]);
  });

  it('nennt, was fehlt (N3)', () => {
    const d = setPlayer(setPlayer(filled(3), filled(3).players[1]!.key, { name: '  ' }), filled(3).players[2]!.key, { factionId: null, color: null });
    expect(step2Problems(d)).toEqual([
      { key: 'newGame.problemName', params: { n: 2 } },
      { key: 'newGame.problemColor', params: { n: 3 } },
      { key: 'newGame.problemFaction', params: { n: 3 } },
    ]);
  });

  it('Volk aus abgewählter Erweiterung wird gemeldet', () => {
    let d = setVariant(filled(3), 'discordantStars', true);
    d = setPlayer(d, d.players[0]!.key, { factionId: 'axis' });
    expect(step2Problems(d)).toEqual([]);
    d = setVariant(d, 'discordantStars', false);
    expect(step2Problems(d)).toEqual([{ key: 'newGame.problemExpansion', params: { n: 1 } }]);
  });

  it('zu viele Spieler nach Abwählen von PoK wird gemeldet', () => {
    expect(step2Problems(setVariant(filled(7), 'pok', false))).toContainEqual({ key: 'newGame.problemTooMany', params: { max: 6 } });
  });

  it('wandelt in ein Spiel-Setup: Sitzreihenfolge, IDs, Namen getrimmt, Sprecher = Position 1', () => {
    let d = filled(3);
    d = setPlayer(d, d.players[0]!.key, { name: '  Anna ' });
    d = movePlayer(d, d.players[2]!.key, -1);
    const setup = toSetup(d);
    expect(setup.players.map((p) => p.name)).toEqual(['Anna', 'Name 3', 'Name 2']);
    expect(setup.players.map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
    expect(setup.speakerId).toBeUndefined();
    expect(setup.variants).toEqual(d.variants);
  });
});

describe('Entwurf: individuelle Startbank (M8-B B3, B4)', () => {
  it('ohne Abweichung: kein startBankSec im Setup', () => {
    expect(emptyDraft().bankOverrides).toEqual({});
    expect('startBankSec' in toSetup(filled(3))).toBe(false);
  });

  it('Abweichungen landen je Spieler-ID im Setup (Sitzreihenfolge → p1, p2, …)', () => {
    let d = filled(4);
    d = setBankOverride(d, d.players[1]!.key, 2130);
    d = setBankOverride(d, d.players[3]!.key, 0);
    expect(toSetup(d).startBankSec).toEqual({ p2: 2130, p4: 0 });
  });

  it('folgt dem Spieler beim Verschieben; entfernte Spieler fallen heraus', () => {
    let d = filled(4);
    const key = d.players[3]!.key;
    d = setBankOverride(d, key, 600);
    d = movePlayer(d, key, -1); // jetzt Position 3
    expect(toSetup(d).startBankSec).toEqual({ p3: 600 });
    d = removePlayer(d, key);
    expect('startBankSec' in toSetup(d)).toBe(false);
  });

  it('„Alle auf Standard“ entfernt alle Abweichungen', () => {
    let d = filled(3);
    d = setBankOverride(d, d.players[0]!.key, 100);
    expect(resetBankOverrides(d).bankOverrides).toEqual({});
  });
});
