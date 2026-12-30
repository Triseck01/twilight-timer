import { availableFactions, type GameSetup, type Variants } from '@twilight-timer/domain';
import type { MessageKey } from '../core/i18n/messages';

/** Eingaben von „Neues Spiel“, bevor ein Spiel angelegt wird (reine Daten, unveränderlich). */
export interface DraftPlayer {
  /** Stabiler Schlüssel für die Liste (ändert sich beim Verschieben nicht). */
  readonly key: number;
  readonly name: string;
  readonly color: string | null;
  readonly factionId: string | null;
}

export interface Draft {
  readonly variants: Variants;
  readonly players: readonly DraftPlayer[];
  readonly nextKey: number;
  /** Von Hand gesetzte Startbank in Sekunden je Spieler-Schlüssel (M8-B); fehlend = Einstellung. */
  readonly bankOverrides: Readonly<Record<number, number>>;
}

const MIN_PLAYERS = 3;

const blank = (key: number): DraftPlayer => ({ key, name: '', color: null, factionId: null });

export function emptyDraft(): Draft {
  return {
    variants: { pok: true, thundersEdge: false, discordantStars: false, monuments: false, tradeGoods: true },
    players: [blank(1), blank(2), blank(3)],
    nextKey: 4,
    bankOverrides: {},
  };
}

export const maxPlayers = (d: Draft) => (d.variants.pok ? 8 : 6);

export function setVariant(d: Draft, key: keyof Variants, value: boolean): Draft {
  return { ...d, variants: { ...d.variants, [key]: value } };
}

export function addPlayer(d: Draft): Draft {
  if (d.players.length >= 8) return d;
  return { ...d, players: [...d.players, blank(d.nextKey)], nextKey: d.nextKey + 1 };
}

export function removePlayer(d: Draft, key: number): Draft {
  if (d.players.length <= MIN_PLAYERS) return d;
  return { ...d, players: d.players.filter((p) => p.key !== key) };
}

export function setPlayer(d: Draft, key: number, patch: Partial<Omit<DraftPlayer, 'key'>>): Draft {
  return { ...d, players: d.players.map((p) => (p.key === key ? { ...p, ...patch } : p)) };
}

/** Verschiebt einen Spieler um eine Position (▲ = −1, ▼ = +1). */
export function movePlayer(d: Draft, key: number, direction: -1 | 1): Draft {
  const from = d.players.findIndex((p) => p.key === key);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= d.players.length) return d;
  const players = [...d.players];
  [players[from], players[to]] = [players[to]!, players[from]!];
  return { ...d, players };
}

/** Ein fehlender Punkt in Schritt 2, als Wörterbuch-Schlüssel mit Platzhaltern (Übersetzung in der Oberfläche). */
export interface Problem {
  readonly key: MessageKey;
  readonly params: Readonly<Record<string, number>>;
}

/** Was in Schritt 2 noch fehlt (leer = „Weiter“ erlaubt). Farben/Völker sind in der Oberfläche bereits eindeutig. */
export function step2Problems(d: Draft): Problem[] {
  const problems: Problem[] = [];
  const max = maxPlayers(d);
  if (d.players.length > max) problems.push({ key: 'newGame.problemTooMany', params: { max } });
  const allowed = new Set(availableFactions(d.variants).map((f) => f.id));
  d.players.forEach((p, i) => {
    const params = { n: i + 1 };
    if (!p.name.trim()) problems.push({ key: 'newGame.problemName', params });
    if (!p.color) problems.push({ key: 'newGame.problemColor', params });
    if (!p.factionId) problems.push({ key: 'newGame.problemFaction', params });
    else if (!allowed.has(p.factionId)) problems.push({ key: 'newGame.problemExpansion', params });
  });
  return problems;
}

export function setBankOverride(d: Draft, key: number, seconds: number): Draft {
  return { ...d, bankOverrides: { ...d.bankOverrides, [key]: seconds } };
}

/** „Alle auf Standard“ (M8-B B3). */
export function resetBankOverrides(d: Draft): Draft {
  return { ...d, bankOverrides: {} };
}

/** Spiel-Setup in Sitzreihenfolge; Sprecher ist Position 1 (Domain-Standard). Abweichende Startbänke je Spieler-ID. */
export function toSetup(d: Draft): GameSetup {
  const id = (i: number) => `p${i + 1}`;
  const banks = Object.fromEntries(
    d.players.flatMap((p, i) => (d.bankOverrides[p.key] === undefined ? [] : [[id(i), d.bankOverrides[p.key]!]])),
  );
  return {
    variants: d.variants,
    players: d.players.map((p, i) => ({ id: id(i), name: p.name.trim(), color: p.color ?? '', factionId: p.factionId ?? '' })),
    ...(Object.keys(banks).length > 0 ? { startBankSec: banks } : {}),
  };
}
