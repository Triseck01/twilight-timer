# packages/domain – Regeln

> **Zweck:** Regeln und Karte der reinen Spiellogik. Gilt zusätzlich zur Root-`CLAUDE.md`.

## Regeln
- **Keine Laufzeitabhängigkeiten**, kein Angular, kein DOM, kein `localStorage` (ADR 0003, Test in `tests/repo/toolchain.test.mjs`).
- **Keine Uhr lesen:** Zeit kommt als `atMs` im Ereignis oder als `nowMs` für Anzeigen. ESLint verbietet `Date.now`, `new Date()`, `performance`, `window`, `document`.
- **Reine Funktionen**, unveränderliche Daten; Zustand ist reines JSON (`types.ts`).
- Fehler werden als `Result` zurückgegeben (`{ ok: false, error: { code, message } }`), nie geworfen. Ungültige Ereignisse ändern nichts.
- Regelgrundlage: Konzept §3 (Spielregeln) und §4 (Zeitmodell). Bei Abweichung zwischen Code und Konzept: anhalten und den Nutzer fragen.
- Tests: Vitest, `*.spec.ts` neben dem Code; Property-Tests mit fast-check. Coverage-Schwelle 95 % (`vitest.config.ts`), `npm test` prüft sie.
- Export nur über `src/index.ts`.

## Modulkarte
| Datei | Inhalt | Hängt ab von |
|---|---|---|
| `types.ts` | Datenmodell, Ereignisse, Fehlercodes, `History`, `ClockView` | – |
| `config.ts` | Voreinstellungen, `updateConfig` (→ „Eigene“) | types |
| `cards.ts` | 8 Strategiekarten, zweisprachige Namen | – |
| `order.ts` | Wahl-, Aktions-, Sekundär-, Abstimmungsreihenfolge, `nextActor` | types |
| `clock.ts` | Uhr aus Zeitstempeln (`baseMs` + `runningSince`) | types |
| `time.ts` | `settleTurn` (Formel §4.1), `liveBank` | types |
| `game.ts` | Zustandsmaschine: `createGame`, `applyEvent` (→ `recordEvent`), `clockView` | alle obigen, stats |
| `history.ts` | Undo/Redo: `dispatch`, `undo`, `redo`; `skipTime` (Uhr überspringt Zeit, „Eingriffe“ offen – ADR 0008) | game, clock |
| `stats.ts` | Statistik fortschreiben (`recordEvent`), `interimStats`, `finalStats` | clock, time |
| `factions.ts` | 64 Völker (EN / DE, Erweiterung), `availableFactions`, `NAALU_ID` – Belege: docs/planning/06, 07 | – |
| `colors.ts` | 8 Spielerfarben (Entscheidung des Nutzers) | – |
| `format.ts` | `formatDuration` (m:ss, Überzeit mit „-“), `parseDuration` (m:ss, h:mm:ss, Minuten) | – |
| `warnings.ts` | `clockWarning`: Pulsieren und überschrittene Ton-Schwellen je Uhr (M8, ADR 0010) | game |

## Ablauf (Schritte in `GameState.step`)
`pick` (Strategie, je 5:00) → `turn` ⇄ `secondary` (Aktion) → `agendaQuestion` (nur solange Agenda nicht aktiv) → `status` → je Agenda: `agendaIntro` → `agendaWindow(when)` → `agendaDiscussion` → `agendaWindow(after)` → `vote` … → `agendaResolve` (zweimal) → nächste Runde `pick`.

## Modellentscheidungen (M1, nicht im Konzept ausbuchstabiert)
- **Agenda (M5):** `agendaIntro` (Vorlesen, keine angezeigte Uhr) → Zeitfenster „Sobald“/„Nachdem“ ab dem Sprecher, wiederholt bis alle hintereinander Nein (LRR 31.20); `agendaReplaced` startet „Sobald“ neu → Abstimmung links vom Sprecher → `agendaResolve` (Tisch-Timer). Fenster und Abhandeln sind Agenda-Tischzeit; gespielte Karten je Fenster zählen in der Statistik.
- **Statistik-Abschnitte:** Ein Abschnitt endet genau dann, wenn der Folgeschritt eine neue Uhr startet (Pause/Fortsetzen ausgenommen) – Antworten innerhalb eines Fensters/einer Sekundärphase behalten die Uhr.
- **Gutschrift kürzt nie:** Liegt die Bank über der Obergrenze (Startbank > Obergrenze), bleibt sie; Gutschrift füllt nur bis zur Obergrenze.
- **Pause/Fortsetzen sind keine Undo-Schritte**; Spielaktionen sind während der Pause gesperrt. Undo während der Pause bleibt pausiert.
- **Undo/Redo-Zeitregel:** Die Uhr des Zielzustands steht auf ihrem Wert zum Zeitpunkt des rückgängig gemachten Ereignisses und läuft ab dem Undo weiter. Undo zum selben Zeitpunkt liefert exakt den vorherigen Zustand.
- **Verlauf:** höchstens 30 Undo-Schritte (`HISTORY_LIMIT`).
- **Handelswaren:** +1 auf jede nicht gewählte Karte am Ende der Strategiephase; wer eine Karte wählt, nimmt ihre Handelswaren (Zähler → 0).
- **Gerätezeit springt zurück:** vergangene Zeit wird nie negativ (`elapsedMs` ≥ 0).
- **Jeder Schritt hat eine Uhr**, auch `agendaQuestion`, `status`, `agendaIntro` – nur für die Statistik (Tischzeit); `clockView` zeigt dort weiterhin `none`.
- **Statistik (M1-S):** nur Summen pro Runde im Zustand (macht Undo/Redo und Speichern automatisch mit). Sekundär- und Statuszeit sind Tischzeit, keinem Spieler zugerechnet; die Abfrage „Agendaphase aktiv?“ zählt zur Aktionsphase, die Agenda-Einleitung zur Agendaphase. Passen zählt als Zug. Zähler (Züge, Überschreitungen, Gutschrift) nur für abgeschlossene Abschnitte; Zeiten im Zwischenstand inklusive laufendem Abschnitt. Runden ohne erfasste Zeit lässt die Endauswertung aus.
- **Pausen überleben Undo/Redo:** Pausenstatus, -dauer und -zahl kommen immer aus dem aktuellen Stand.
- Invariante (Property-Test): ohne Undo gilt netto + Pausen = brutto; Summe der Runden = netto.
- **Initiative-0-Token** folgt aus der Volkswahl (Naalu), kein Schalter. Sprecher in Runde 1 = Position 1, wenn nicht angegeben.
- **Keleres** ist mit PoK oder Thunder's Edge verfügbar; Uncharted Space bringt keine Völker (kein Schalter).
- **Sekundärphase reihum (M4, ersetzt Konzept §4.2):** Reihenfolge links vom Aktiven inkl. Gepasster; `secondaryAnswer {use}` je Spieler, `secondaryDone` = „Rest: alle Nein“. Ein Tisch-Timer (Schritt-Uhr) läuft über alle Antworten; Statistik-Abschnitt endet erst mit der letzten Antwort. Genutzte Sekundärfähigkeiten zählen pro Spieler/Runde/Karte.
- **Eingriffe (M6):** `setSpeaker` (gilt für danach beginnende Reihenfolgen), `setActive` (rechnet ab; keine Gepassten), `skipTurn` (Zeit verfällt), `extraTurn` (rechnet ab; `returnAfter` im Zug/der Sekundärphase führt danach zum ursprünglich Nächsten), `swapCards`, `setInitiativeZero` (je Runde; `nextRound` setzt `initiativeZeroDefault`), `reverseVoting` (nur diese Agenda), `adjustBank` (±60 000 ms), `endGame` → Schritt `finished` (Uhr steht) → `declareWinner`. Statistik: nur `endTurn/pass/primaryDone/setActive/extraTurn` zählen als Zug; Brutto endet bei `finishedAtMs`.
- **Bedenkzeit in Fragerunden (M7-W):** keine eigene Uhr. `askedAtMs` im Schritt `secondary`/`agendaWindow` merkt den Stand des Tisch-Timers, als der Gefragte dran kam; `askedTimer` (view) = Tisch-Timer − `askedAtMs`. Pause und Undo wirken dadurch automatisch. Statistik `thinkMs` je Spieler/Runde bei `secondaryAnswer`, `secondaryDone`, `windowAnswer`, `windowClose` (Tischzeit, keine Bank). Spielstände ohne `thinkMs` ergänzt `parseSavedGame` mit 0.
- **Ankündigung (M7-T):** Uhren von `pick`/`turn` starten mit negativem `baseMs` (−`announceSec`); solange negativ, zeigt die Oberfläche den Nächsten. Abgerechnet wird nur `countedMs` (≥ 0) – Zugende in der Ankündigung = 0 s. Pause/Undo/Speichern brauchen keine Sonderlogik. `startNow` überspringt (kein Undo-Schritt, wie Pause). Vorlauf höchstens 30 s (`parseSavedGame`). Ankündigung 0 → `baseMs` 0 (nie −0, sonst JSON-Vergleich ungleich). Tests nutzen `TEST_CONFIG` (Ankündigung 0).
- **Diskussion und Stimmen (M7-A):** `agendaDiscussion` nach „Sobald“ (Countdown `discussionSec`, dann ins Minus; Agenda-Tischzeit; `reversedVoting` wird durchgereicht); `discussionDone` → „Nachdem“. `endVote {option?, votes?}` summiert `tally` {a, b} im Schritt `vote`, übernommen nach `agendaResolve`. Neue Konfigurationsfelder ergänzt `parseConfig` mit Standard; `parseSavedGame` normalisiert die Konfiguration alter Spielstände.
- **Politik (M7-PO, LRR 81.6):** Nach `primaryDone` mit Karte 3 hat die Sekundärphase `speakerPending: true`; erst `chooseSpeaker` (nicht der amtierende Sprecher) gibt Antworten frei. Testszenarien, die Politik nur nebenbei spielen, stellen den Sprecher per Hilfe wieder her (`keepSpeakerIfPending` in `test-utils.ts`).
