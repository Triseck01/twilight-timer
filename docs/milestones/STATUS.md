# Meilenstein-Status

> **Zweck:** Aktueller Meilenstein, Akzeptanzkriterien und Freigaben des Nutzers. Änderungen nur mit Bestätigung des Nutzers.

**Aktuell:** M8-A (sicherer Bereich), Abnahme M8/M8-B/M8-S/M8-T am iPad
**Als Nächstes:** M8-W – Display wachhalten (Wake Lock), danach M9

| Meilenstein | Kriterien freigegeben | Abnahme |
|---|---|---|
| M0a Projektgrundlage | ✅ 2026-11-06 durch Nutzer | ✅ 2026-11-06 (Commit `527a4b6`) |
| M0b PWA auf dem iPad | ✅ 2026-11-06 durch Nutzer | ✅ 2026-11-06 am iPad: Installation, Vollbild, offline, Update-Hinweis (`ad38a44` → `d2bd8ce`) |
| M1 Kernlogik ohne Oberfläche | ✅ 2026-11-06 durch Nutzer | ✅ 2026-11-06 inkl. M1-S (Commits `ab9660a`, `e43a71e`) |
| M2 Einstellungen, Neues Spiel | ✅ 2026-11-06 durch Nutzer | ✅ 2026-11-06 am iPad inkl. Logos und Sprache (`0cfb67d`) |
| M3 Strategiephase (+C, +H) | ✅ 2026-11-06 durch Nutzer | ✅ 2026-11-06 am iPad (`c339871`) |
| M4 Aktionsphase | ✅ 2026-11-06 durch Nutzer | ✅ 2026-11-06 am iPad (`f3aec71`) |
| M5 Status- und Agendaphase | ✅ 2026-11-06 durch Nutzer | ✅ 2026-11-06 am iPad (`e874efe`) |
| M6 Eingriffe, Spielende, Endauswertung | ✅ 2026-11-06 durch Nutzer | ✅ 2026-11-06 am iPad (`d16c988`) |
| M7 Speichern, Spieleliste, Export/Import (+PO) | ✅ 2026-11-06 durch Nutzer | ✅ 2026-11-06 am iPad (`606aa57`) |
| M8–M9 | siehe Konzept §8 | – |

## M0a – Akzeptanzkriterien (freigegeben 2026-11-06)

| # | Kriterium | Prüfung |
|---|---|---|
| AC1 | Frischer Klon auf macOS: `npm ci` + `npm run verify` grün | CI (`.github/workflows/ci.yml`, macOS) + lokal durch Nutzer |
| AC2 | Falsche Node-Version → `npm ci` bricht verständlich ab | `tests/repo/node-version.test.mjs` |
| AC3 | `scripts/bootstrap.sh` prüft Homebrew/Node 26, nennt Befehle, fragt vor Installation | `tests/repo/bootstrap.test.mjs` |
| AC4 | Hook blockiert Dev-Server, erlaubt Test/Build | `tests/repo/dev-server-hook.test.mjs` |
| AC5 | Monorepo `apps/web` (Angular 22.2) + `packages/domain`; Web nutzt Domain-Funktion; Build grün | `tests/repo/toolchain.test.mjs`, `apps/web/src/app/app.spec.ts`, `ng build` |
| AC6 | Lint verbietet `Date.now`/`window`/`document` in `domain` | `tests/repo/domain-lint.test.mjs` |
| AC7 | TypeScript 6.0.x gepinnt + ADRs | `tests/repo/toolchain.test.mjs` |
| AC8 | `CLAUDE.md`, `AGENTS.md`, `AGENT.md`, `BRAIN.md`, `README.md` mit Zweckzeile; README nennt Befehle | `tests/repo/docs-and-settings.test.mjs` + Durchsicht |
| AC9 | `docs/milestones/**` nur mit Bestätigung | `tests/repo/docs-and-settings.test.mjs` |

Nicht in M0a: PWA/Service Worker, GitHub Pages, Spiellogik, Skills, TDD-Gate-Hook.

## M1 – Akzeptanzkriterien (freigegeben 2026-11-06)

Regelentscheidungen des Nutzers: zweiter Wahldurchgang (3–4 Spieler) in derselben Reihenfolge; bei zwei Karten zählt die niedrigere Kartennummer. Signal bei Überzeit in der Aktionsphase → M8.

| # | Kriterium |
|---|---|
| AC1 | Voreinstellungen Bank mit Gutschrift (Standard), Hybrid, Nur Zeiten, Eigene mit Werten aus §4.1/§4.6; jede Feldänderung → „Eigene“ |
| AC2 | Konfiguration wird beim Anlegen kopiert; spätere Änderungen wirken nicht auf laufende Spiele |
| AC3 | Zugabrechnung nach Formel §4.1: Überlauf kostet Bank; Gutschrift nur wenn an, nicht beim Passen (außer „Pass gutschreiben“), gedeckelt |
| AC4 | Bank darf negativ werden |
| AC5 | Live-Anzeige nur aus Zeitstempeln (`nowMs`), deterministisch |
| AC6 | Pausen kosten niemanden Zeit (alle Phasen); Pausendauer separat gezählt |
| AC7 | Wahl ab Sprecher im Uhrzeigersinn, unabhängig von der Vorrunde; 3–4 Spieler: zwei Durchgänge, gleiche Reihenfolge |
| AC8 | Aktionsreihenfolge nach Initiative, niedrigere von zwei Karten; Naalu-Token = Initiative 0 |
| AC9 | Sekundär: links vom Aktiven im Uhrzeigersinn, inkl. Gepasster; Abstimmung: links vom Sprecher, Sprecher zuletzt |
| AC10 | Phasen Strategie → Aktion → Status → Agenda (wenn aktiv) → nächste Runde; Abfrage „Agendaphase aktiv?“; „Ja“ dauerhaft, gilt schon in derselben Runde |
| AC11 | Passen gesperrt bis alle eigenen Karten benutzt; Gepasste übersprungen; letzter Spieler je Aktion neue Zugzeit; Phase endet, wenn alle gepasst |
| AC12 | „Primär erledigt“ rechnet ab; Sekundärphase ohne Zugzeit/Bank, nur hochlaufend; „Sekundär abgeschlossen“ → nächster nach Initiative |
| AC13 | Strategie 5:00, Agenda 3:00 pro Stimme fest ohne Bank, zwei Agenden; Status ohne Uhr; nicht gewählte Karten +1 Handelsgut |
| AC14 | Undo/Redo stellt Zustand und Bank exakt wieder her; Zeit zwischen Fehlklick und Undo niemandem angerechnet; neue Aktion verwirft Redo; Eintrag = Event + Zustand |
| AC15 | Ungültige Aktionen → klarer Fehler, Zustand unverändert, kein Absturz |
| AC16 | Spielzustand verlustfrei als JSON speicher- und ladbar |

Prüfung: Beispieltabellen (3–8 Spieler), Property-Tests (fast-check), Branch-Coverage ≥ 95 % in `domain`, Durchlauf 5 Spieler × 2 Runden.

## M1-S – Statistik mitzählen (freigegeben 2026-11-06)

Entscheidungen des Nutzers: Sekundärphase keinem Spieler zurechnen (Tischzeit); Statusphase als Tischzeit; Endauswertung mit Zeit pro Spieler pro Runde; Auszeichnungen später (mit der Anzeige).

| # | Kriterium |
|---|---|
| S1 | Pro Spieler und Runde: Strategie-/Aktions-/Agendazeit, Züge, längster Zug, Züge über Zugzeit + Überzeit, gutgeschriebene Zeit, gewählte Karten, Wahlen/Stimmen über Limit, Pass-Position |
| S2 | Pro Spieler: Tiefststand der Bank |
| S3 | Pro Runde (Tisch): Dauer je Phase (Strategie, Aktion, Sekundär, Status, Agenda); Sekundärzeit gesamt und pro Karte |
| S4 | Spiel: Startzeit, Runde der Agenda-Freischaltung, Pausendauer und Pausenzahl; Pausen in keinem anderen Wert |
| S5 | Zwischenstand zum Zeitpunkt jetzt inkl. laufendem Abschnitt |
| S6 | Endauswertung: Übersicht, Spieler × Runde, pro Spieler, pro Runde |
| S7 | Undo/Redo: Statistik konsistent, Zeit zwischen Fehlklick und Undo zählt nirgends |
| S8 | JSON verlustfrei; nur Summen, kein Einzelzug-Log |

Umsetzung M1-S: `packages/domain/src/stats.ts`, 19 Tests (Szenario von Hand nachgerechnet, Property-Invarianten), 6/7 Mutationen erkannt, die siebte war gleichwertiger Code (vereinfacht).

### Anzeige der Statistik (später, ab M5 oder eigener Meilenstein nach M7)
- **Zwischenstand** (Button „Statistik“, Overlay, Uhr läuft weiter): Spieldauer netto/brutto, Runde, Pausendauer; pro Spieler Gesamtzeit, Ø pro Zug, Bank, Züge über Limit; aktuelle Runde nach Phasen.
- **Endauswertung:** Übersicht; Tabelle Spieler × Runde (aufklappbar nach Phase); pro Spieler Summen, Anteil, Züge/Ø/längster Zug, Überzeit, Bank (Ende, Tiefststand, Gutschrift), Karten pro Runde, Ø Wahl/Stimme, Pass-Position; pro Runde Phasendauern und Sekundärzeit pro Karte; Export.
- **Auszeichnungen** (Wunsch des Nutzers, später): schnellster Spieler, „Der Grübler“, Bankkönig, sparsamster Strategiewähler.

## M2 – Akzeptanzkriterien (freigegeben 2026-11-06)

Entscheidungen des Nutzers: Farben Schwarz, Rot, Blau, Grün, Gold, Lila, Neonorange, Neonpink (je einmal); Sitzreihenfolge per ▲▼; kein Vorausfüllen; Neues Spiel in Schritten; Sprecher Runde 1 = Position 1; Volk pro Spieler (Pflicht, je einmal) aus Basisspiel, PoK, Keleres, Thunder's Edge, Discordant Stars, Uncharted Space; Namen Englisch / Deutsch wo vorhanden; Naalu-Schalter entfällt (aus Volkswahl abgeleitet); **keine Live-Zeile** zur Spieldauer (Abweichung von Konzept §4.6, Schätzung nicht belastbar); Playwright (WebKit) erlaubt.

| # | Kriterium |
|---|---|
| D1 | Völkerkatalog (Name EN / DE, Erweiterung) nach geprüfter Liste |
| D2 | Genau ein Volk pro Spieler; Volk und Farbe je höchstens einmal; Volk aus gewählter Erweiterung |
| D3 | Naalu gespielt → Initiative-0-Token bei diesem Spieler; sonst kein Token |
| D4 | Sprecher Runde 1 = Position 1 |
| E1 | Startbildschirm: Neues Spiel, Einstellungen |
| E2 | Einstellungen: 4 Voreinstellungen, −/+ in festen Schritten, Schalter, abhängige Felder, „Eigene“, Standard wiederherstellen |
| E3 | Einstellungen überstehen Neuladen; beschädigte Daten → Standard |
| N1 | Schritt 1: Erweiterungen (PoK an, TE, DS, US), Handelswaren (an) |
| N2 | Schritt 2: 3–8 Spieler (ohne PoK 3–6), Name, Farbe, Volk (gruppiert, Suche), ▲▼, Sprecher markiert, Belegtes ausgegraut |
| N3 | Weiter gesperrt mit Hinweis; Zurück behält Eingaben |
| N4 | Schritt 3: Zusammenfassung, Spiel starten → Platzhalter |
| Q1 | Playwright WebKit iPad quer: Einstellung nach Reload, 5-Spieler-Spiel anlegen |
| Q2 | axe ohne Fehler; Farbe nie einziges Merkmal; Schwarz gut erkennbar |
| Q3 | Kurze Begriffe zweisprachig |

## M2-L – Sprache (freigegeben 2026-11-06, Teil von M2)

Entscheidung des Nutzers: Oberfläche standardmäßig nur Deutsch; Umschalter auf Englisch; Völker- und Strategiekartennamen immer zweisprachig (eingestellte Sprache zuerst, DS nur Englisch); Farben einsprachig. Ersetzt Konzept §1 Punkt 10 (kurze Begriffe zweisprachig).

| # | Kriterium |
|---|---|
| L1 | Standard Deutsch: alle Oberflächentexte nur deutsch (inkl. aria, Titel, Hinweise, Fehler) |
| L2 | Völker- und Kartennamen zweisprachig, eingestellte Sprache zuerst; DS nur Englisch |
| L3 | Umschalter in Einstellungen: sofort, bleibt nach Neuladen, setzt `lang` der Seite |
| L4 | Jeder Text in beiden Sprachen (Typprüfung); Test findet fest eingetragene Texte in Vorlagen |
| L5 | Browser-Test: Start Deutsch, Englisch bleibt nach Neuladen, axe in beiden Sprachen |

## M3 – Akzeptanzkriterien (freigegeben 2026-11-06)

Gestaltung (Nutzer): Layout wie vorgeschlagen (oben Wählender in Spielerfarbe mit Restzeit, darunter 8 Karten 4×2, rechts Pause/Undo/Redo); Antippen wählt sofort (Undo bei Fehlgriff); vergebene Karten ausgegraut mit Name/Farbe; Pause als Vollbild-Overlay mit „Fortsetzen“ und Pausendauer.

| # | Kriterium |
|---|---|
| S1 | Wählender: Farbfläche, Name, Volk mit Logo, „Wahl x von n“ (3–4 Spieler: Durchgang), „Als Nächstes“ |
| S2 | Restzeit (Einstellung, Standard 5:00) groß, live aus Zeitstempeln; nach Ablauf rot ins Minus (Ton/Warnfarben M8) |
| S3 | 8 Karten mit Nummer und zweisprachigem Namen; vergebene ausgegraut mit Wähler; Handelswaren auf freien Karten (wenn an) |
| S4 | Pause-Overlay, alle Uhren stehen, Pausenzeit zählt niemandem |
| S5 | Undo/Redo gesperrt, wenn nicht möglich; Undo holt vorigen Wähler mit Restzeit zurück |
| S6 | Nach letzter Wahl: Aktionsreihenfolge (Initiative, Karte, Spieler, Naalu „0“) als Platzhalter bis M4 |
| S7 | Live-Anzeige mehrmals pro Sekunde; nach App-Wechsel/Sperre korrekte Zeit |
| S8 | Texte über Wörterbuch, axe ohne Fehler; Playwright: 5 Spieler komplett, 3 Spieler zwei Durchgänge, Undo, Pause |

„Runde 2 beginnt beim Sprecher“: Domain-Test seit M1; Browser-Test, sobald Runde 2 erreichbar ist (M5).

## M3-C – Bestätigung der Kartenwahl, größere Uhr (freigegeben 2026-11-06)

Gestaltung (Nutzer): Abfrage mittig als Fenster; Uhr doppelt so groß.

| # | Kriterium |
|---|---|
| C1 | Antippen einer freien Karte öffnet Abfrage (Nummer, Kartenname zweisprachig, Wählender); noch nichts gewählt |
| C2 | „Wählen“ wählt; „Abbrechen“, Escape, Tippen daneben schließen ohne Wahl |
| C3 | Restzeit läuft während der Abfrage weiter |
| C4 | Pause während der Abfrage schließt sie |
| C5 | Fokus auf „Wählen“, nach Abbrechen zurück auf die Karte; axe ohne Fehler; DE/EN |
| C6 | Undo wie bisher; Browser-Tests bestätigen jede Wahl |
| C7 | Restzeit ca. doppelt so groß (≥ 12 rem auf iPad quer); alle 8 Karten ohne Scrollen sichtbar |

## M3-H – Hauptmenü und Fortsetzen (freigegeben 2026-11-06)

Entscheidungen des Nutzers: Rückkehr ins Spiel zeigt zuerst das Pause-Fenster; Rückfrage bei „Neues Spiel“ direkt beim Antippen.

| # | Kriterium |
|---|---|
| H1 | Knopf „Hauptmenü“ in der Steuerleiste der Spielansicht |
| H2 | Verlassen der Spielansicht (jeder Weg) pausiert automatisch; Zeit zählt niemandem, wird als Pause erfasst |
| H3 | Startbildschirm zeigt bei laufendem Spiel „Spiel fortsetzen“ mit Runde/Phase → Spielansicht mit Pause-Fenster |
| H4 | „Neues Spiel“ bei laufendem Spiel: Rückfrage „Laufendes Spiel verwerfen?“ (Verwerfen/Abbrechen) |
| H5 | Zwischendurch geänderte Einstellungen wirken nicht auf das laufende Spiel |
| H6 | DE/EN, axe ohne Fehler; Browser-Test Spiel → Hauptmenü → Uhr steht → fortsetzen |

Grenze bis M7: Neuladen/Schließen der App beendet das Spiel.

## M4 – Akzeptanzkriterien (freigegeben 2026-11-06)

Entscheidungen des Nutzers: Layout nach §5.2 wie skizziert; große Uhr wechselt nach Ablauf der Zugzeit auf die Bank (rot im Minus, wenn leer); Passen mit Rückfrage; Hinweistext bei gesperrtem Passen; **Sekundärphase: jeder Spieler wird reihum gefragt (Ja/Nein), ein gemeinsamer Tisch-Timer ohne Limit** (ersetzt Konzept §4.2 „ein Button“); zusätzlich „Rest: alle Nein“; Statistik zählt genutzte Sekundärfähigkeiten pro Spieler, Runde und Karte.

| # | Kriterium |
|---|---|
| D-S1 | Sekundärphase führt Reihenfolge links vom Aktiven im Uhrzeigersinn inkl. Gepasster und den aktuell Gefragten |
| D-S2 | Ereignis Antwort Ja/Nein → nächster; nach dem letzten: nächster nicht gepasster Spieler nach Initiative |
| D-S3 | Tisch-Timer läuft durch die Sekundärphase (nur Pause hält an), niemandem berechnet |
| D-S4 | Undo/Redo pro Antwort; Zustand JSON-speicherbar |
| A1 | Initiative-Leiste (Initiative, Farbe, Name; Aktiver hervorgehoben; Gepasste sichtbar markiert); „Runde n · Aktionsphase · x/n gepasst“ |
| A2 | Aktiver Spieler: Farbfläche, Name, Volk+Logo, Karten-Abzeichen zweisprachig, große Uhr (13 rem), Bank, Zugzeit-Balken, „Als Nächstes“ |
| A3 | Große Uhr: Zugzeit; danach Bank live; Bank leer → rot ins Minus (Warnfarben/Ton M8) |
| A4 | „Nächster Spieler“ rechnet nach Zeitmodell ab, Nächster nach Initiative, Gepasste übersprungen |
| A5 | Karten-Abzeichen antippen → benutzt (durchgestrichen), großer Knopf „Primär erledigt“ |
| A6 | Sekundärphase: Karte, Spieler, Tisch-Timer hochlaufend, Reihenfolge mit Antworten (✓/✗), Gepasste markiert, Frage „<Name>: Sekundärfähigkeit nutzen?“ Nein/Ja, „Rest: alle Nein“ |
| A7 | Passen mit Rückfrage; gesperrt bis eigene Karten benutzt (Hinweistext); letzter Spieler erhält je Aktion neue Zugzeit |
| A8 | Alle gepasst → Platzhalter „Aktionsphase beendet“ (bis M5) |
| A9 | Pause, Undo (inkl. Abzeichen, Primär, Antworten, Passen), Redo, Hauptmenü |
| A10 | DE/EN, axe; Browser-Test: komplette Aktionsphase 5 Spieler inkl. Strategiekarte mit Sekundärphase, Passsperre, Undo, letzter Spieler mehrere Züge, Zeitrechnung mit gesteuerter Uhr |
| A11 | Gepasste werden in der Sekundärphase gefragt; danach nächster nicht gepasster Spieler (Domain + Browser) |
| S9 | Statistik: genutzte Sekundärfähigkeiten pro Spieler, Runde und Karte; Endauswertung zeigt Summe und je Karte |

## M5 – Akzeptanzkriterien (freigegeben 2026-11-06)

Entscheidungen des Nutzers: Statusphase mit Merkliste der 8 Schritte und Wertungsreihenfolge nach Initiative; „Ja“ bei der Agendafrage ohne Rückfrage (Undo reicht); Hinweis „Planeten bereitmachen“ bei Agenda 2; Zeitfenster „Sobald“/„Nachdem“ **nach offizieller Regel ab dem Sprecher** (LRR 31.20, wiederholt bis alle hintereinander Nein); eigener Schritt „Ergebnis abhandeln“ mit Tisch-Timer; Statistik zählt gespielte Karten je Fenster; Knopf „Agenda ersetzt“ (Antrag ablehnen) startet das „Sobald“-Fenster neu. Schließt Konzept §3.5 [OFFEN] „Zeitfenster für Aktionskarten“.

Ablauf je Agenda: Vorlesen → „Sobald eine Agenda aufgedeckt wird“ → „Nachdem eine Agenda aufgedeckt wurde“ → Abstimmung (3:00/Spieler, links vom Sprecher, Sprecher zuletzt) → Ergebnis abhandeln. Zweimal, dann nächste Runde.

| # | Kriterium |
|---|---|
| G1 | Alle gepasst → „Agendaphase aktiv?“ (Custodians-Token), Ja/Nein; entfällt, wenn schon aktiv |
| G2 | Statusphase ohne Uhr: Merkliste 8 Schritte, Wertungsreihenfolge nach Initiative, „Weiter“; Tischzeit erfasst |
| G3 | Agenda-Einleitung „Agenda x von 2 – Sprecher liest vor“, Sprecher, „Vorgelesen“ |
| G4 | Abstimmung: Abstimmender groß, 3:00 groß, rot im Minus, Reihenfolge links vom Sprecher/Sprecher zuletzt, „Stimme abgegeben“ |
| G5 | Runde 2: Strategiephase, Sprecher zuerst, Handelswaren sichtbar (Browser-Test) |
| G6 | Pause/Undo/Redo/Hauptmenü überall; Undo über Phasengrenzen; kein Scrollen |
| G7 | DE/EN, axe; Browser-Tests: Zyklus mit „Ja“ (Runde 2 ohne Frage), Zyklus mit „Nein“ (Frage kommt wieder) |
| G8 | Fenster „Sobald“: ab Sprecher im Uhrzeigersinn, Nein / Ja, gespielt / Niemand mehr; nach Ja erneute Runde; Ende nach allen „Nein“ in Folge |
| G9 | Fenster „Nachdem“: gleich; danach Abstimmung |
| G10 | Tisch-Timer je Fenster hochlaufend, Agenda-Tischzeit; Undo pro Antwort; beide Agenden; „Agenda ersetzt“ startet „Sobald“ neu ab Sprecher |
| G11 | Nach letzter Stimme „Ergebnis abhandeln“ mit Tisch-Timer, „Abgehandelt“; Agenda-Tischzeit |
| G12 | Statistik: gespielte Karten je Fenster pro Spieler und Runde; Endauswertung |

## M6 – Akzeptanzkriterien (freigegeben 2026-11-06)

Knopf „Eingriffe“ in der Steuerleiste (prominent mit Thunder's Edge), zeigt nur in der Phase Mögliches; jeder Eingriff per Undo rücknehmbar. Nutzer zusätzlich: nach „Spiel beenden“ Frage nach dem Sieger, Siegerfeier, Endauswertung (aus M1-S vorgezogen; Auszeichnungen später, Export M7).

| # | Kriterium |
|---|---|
| E1 | Sprecher ändern (immer): gilt für alle danach beginnenden Reihenfolgen; laufende Fragerunde unverändert |
| E2 | Aktiven Spieler wählen (Aktion): laufender Zug normal abgerechnet, dann gewählter Spieler, danach ab ihm nach Initiative |
| E3 | Zug überspringen (Aktion): Zug verfällt, Zeit nicht abgerechnet, Nächster nach Initiative |
| E4 | Zusatzzug (Aktion, auch Gepasste): laufender Zug abgerechnet, gewählter Spieler sofort mit voller Zugzeit; danach der ohne Unterbrechung Nächste; Gepasste bleiben gepasst |
| E5 | Strategiekarten tauschen (Aktion): Besitzer tauschen, Initiative neu, Aktiver bleibt |
| E6 | Initiative-0-Token geben (Strategie/Aktion): für diese Runde, Reihenfolge neu; nächste Runde wieder bei Naalu |
| E7 | Abstimmung gegen den Uhrzeigersinn (Agenda, vor erster Stimme): nur diese Agenda, rechts vom Sprecher beginnend, Sprecher zuletzt |
| E8 | Bank ±1 Minute pro Spieler (immer) |
| E9 | Spiel beenden (immer, Rückfrage): Uhren stoppen; „Wer hat gewonnen?“ (Spieler oder „Ohne Sieger“); Sieger gespeichert; Undo zurück ins Spiel |
| E10 | „Eingriffe“ zeigt nur Mögliches; mit Thunder's Edge prominent |
| E11 | Jeder Eingriff eigener Undo-Schritt; JSON; Statistik stimmig |
| E12 | DE/EN, axe; Domain-Tests je Eingriff; Browser-Test mit Eingriffen und Undo |
| E13 | Siegerfeier ~5 s Vollbild in Siegerfarbe, Logo, „Sieg für <Name>!“, Konfetti; Antippen überspringt; „Bewegung reduzieren“ ohne Konfetti; Kontrast ok |
| E14 | Endauswertung (M1-S 2a–2d) DE/EN; ohne Sieger keine Feier/Krone |
| E15 | Browser-Test: beenden → Sieger → Feier überspringen → Endauswertung; axe; Undo zurück ins Spiel |

## M7 – Akzeptanzkriterien (freigegeben 2026-11-06)

Entscheidungen des Nutzers: Abwesenheit > 5 Minuten → automatische Pause ab letzter Aktivität, darunter läuft die Uhr weiter; mehrere gespeicherte Spiele mit Liste (Rückfrage „Laufendes Spiel verwerfen?“ aus M3-H entfällt); beendete Spiele bleiben bis zum Löschen.

| # | Kriterium |
|---|---|
| P1 | Jede Änderung sofort gespeichert (inkl. Pause, Undo); Neuladen stellt exakt wieder her inkl. Undo-Schritten |
| P2 | Neuladen mitten im Zug: Zeit läuft korrekt weiter |
| P3 | Abwesenheit > 5 min seit letzter Aktivität → Pause ab diesem Zeitpunkt, Pause-Fenster beim Öffnen |
| P4 | „Gespeicherte Spiele“: Datum, Spieler/Farben, Stand bzw. Beendet + Sieger; Fortsetzen/Ergebnis, Exportieren, Löschen (Rückfrage); „Spiel fortsetzen“ = zuletzt gespielt |
| P5 | Mehrere Spiele; „Neues Spiel“ verwirft nichts mehr |
| P6 | Export als JSON-Datei; Import streng geprüft, ungültig → Meldung, nichts geändert; importiertes Spiel in der Liste |
| P7 | Speicher voll/blockiert → sichtbarer Hinweis, Spiel läuft im Speicher weiter |
| P8 | Version im Speicherformat; unbekannte/neuere Version abgelehnt |
| P9 | DE/EN, axe; Browser-Tests: Neuladen im Zug, Abwesenheit → Pause, Liste, Export/Import |

Speicher: beendete Spiele werden kompakt (nur Endstand) gespeichert – nach dem Neuladen ist „Zurück ins Spiel“ bei beendeten Spielen daher nicht mehr möglich.

## M7-PO – Sprecherwahl nach Politik, manuelles Veröffentlichen (freigegeben 2026-11-06)

Regel (LRR v2.0 DE, 81.6): Bei Politik-Primär wählt der aktive Spieler einen Spieler **außer dem amtierenden Sprecher**; dieser erhält den Sprechermarker. (Konzept §3.6 „auch sich selbst“ ist damit präzisiert: selbst ja, amtierender Sprecher nein.)

| # | Kriterium |
|---|---|
| PO1 | Nach „Primär erledigt“ mit Politik (Karte 3): „Wer wird neuer Sprecher?“, ein Knopf je Spieler, amtierender Sprecher gesperrt; erst danach Sekundärphase |
| PO2 | Neuer Sprecher gilt sofort für danach beginnende Reihenfolgen (Agenda derselben Runde, nächste Strategiephase); Sprecher-Markierung wechselt |
| PO3 | Undo nimmt die Sprecherwahl zurück; manueller Eingriff bleibt |
| PO4 | Domain-, Web- und Browser-Test (Agenda-Fenster beginnt beim neuen Sprecher) |
| CI1 | CI per „Run workflow“ manuell startbar; veröffentlicht dann ebenfalls (nur `main`) |

## M7-SE – Spielende sichtbarer (freigegeben 2026-11-06)

Entscheidung des Nutzers: beide Wege; **keine Siegpunktzählung** (Timer bleibt schlank). Statusphase wertet nach Initiative (LRR 82.1) – bereits so umgesetzt.

| # | Kriterium |
|---|---|
| SE1 | Statusphase: zweiter Knopf „Spiel beenden (Siegpunktziel erreicht)“ neben „Weiter“ |
| SE2 | Jede Phase: kleiner Knopf „Spiel beenden“ unter „Hauptmenü“, mit Rückfrage |
| SE3 | „Eingriffe → Spiel beenden“ bleibt; Browser-Test für beide neuen Wege |

## M7-W – Timer pro Person in Fragerunden (freigegeben 2026-11-06)

Entscheidungen des Nutzers: gilt für die Agenda-Fenster „Sobald“/„Nachdem“ **und** die Sekundärphase; Bedenkzeit zählt in der Statistik.

| # | Kriterium |
|---|---|
| W1 | Für die gerade gefragte Person zählt ein eigener Timer ab 0:00 hoch (kein Limit, nie rot, kein Minus) |
| W2 | Nach jeder Antwort beginnt der Timer der nächsten Person bei 0:00, auch in Wiederholungsrunden |
| W3 | Personen-Timer groß, Tisch-Timer klein darunter sichtbar |
| W4 | Pause hält ihn an; Undo stellt die Zeit der vorigen Person wieder her, Zeit zwischen Fehlklick und Undo zählt nicht |
| W5 | Fenster- und Sekundärzeit bleiben Tischzeit; keine Bankbelastung |
| W6 | Statistik: Bedenkzeit pro Spieler und Runde (Fenster und Sekundär), Endauswertung zeigt sie |
| W7 | DE/EN, axe; Domain-, Unit- und Browser-Test (Timer springt nach jeder Antwort auf 0:00) |

## M7-UI – Querformat besser nutzen (freigegeben 2026-11-06)

| # | Kriterium |
|---|---|
| U1 | Spielerfläche füllt in allen Phasen die verfügbare Höhe; kein leerer Streifen unten |
| U2 | Logo in der Spielerfläche 96 px (statt 40), Volksname ~1,5 rem, Spielername größer (Strategie, Aktion, Abstimmung, Sprecher Agenda) |
| U3 | Uhr ≥ 16 rem, soweit die Breite reicht; Name/Volk nicht abgeschnitten |
| U4 | Leisten (Initiative, Abstimmungs-/Fensterreihenfolge) größer, mit Volkslogo (~40 px) |
| U5 | „Als Nächstes“ größer, mit Logo und Name |
| U6 | Strategiekarten höher, Namen größer, nutzen den Platz bis unten |
| U7 | Rechte Steuerleiste unverändert |
| U8 | Browser-Tests iPad quer: kein Scrollen, nichts abgeschnitten, Logo ≥ 96 px, Uhr ≥ 16 rem gemessen; axe; auch 8 Spieler mit langen Volksnamen |

## M7-A – Agenda: Diskussion, Stimmzeit, Stimmen-Zähler (freigegeben 2026-11-06)

Ablauf je Agenda (Entscheidung des Nutzers): Vorlesen → „Sobald“ (Veto) → **Diskussion** → „Nachdem“ (Rider, Hack Election …) → Abstimmung → Ergebnis abhandeln. „Agenda ersetzt“ führt wie bisher zurück zu „Sobald“ (danach neue Diskussion).

| # | Kriterium |
|---|---|
| A1 | Nach „Sobald“: Diskussion mit Countdown (Standard 8:00), groß, Tischzeit |
| A2 | Nach Ablauf rot ins Minus; weiter mit „Diskussion beendet“ (auch vorzeitig) |
| A3 | Stimmzeit pro Spieler Standard 2:00 (alle Voreinstellungen); Diskussionsdauer in den Einstellungen änderbar; laufende Spiele behalten ihre Werte; alte Einstellungen/Spielstände laden weiter |
| A4 | Ziffernblock (0–9, ⌫) für die Stimmenzahl; „A“, „B“ oder „Enthaltung“ schließt die Stimme ab; Summen „A: x · B: y“ sichtbar |
| A5 | Undo pro Stimme; Summen auch beim Ergebnis-Abhandeln; Pause, DE/EN, axe; Browser-Test |

## M7-T – Ankündigung des Nächsten (freigegeben 2026-11-06)

| # | Kriterium |
|---|---|
| T1 | 8 s Ankündigung im Vollbild (Spielerfarbe, Logo, Name) vor jedem Zug der Aktionsphase und vor jeder Wahl der Strategiephase |
| T2 | Während der Ankündigung läuft keine Zug-/Wahlzeit, keine Bank; danach startet sie automatisch; Antippen startet sofort |
| T3 | Pause hält die Ankündigung an; Undo führt zum vorigen Zug bzw. zur vorigen Wahl |
| T4 | Browser-Test mit gesteuerter Uhr (Strategie und Aktion) |

## M7-V – Verbesserungen nach dem Testspiel (freigegeben 2026-12-24)

Entscheidungen des Nutzers: Undo bleibt wie bisher (Uhr läuft ab Stand beim Fehlklick; bei Bedarf Bank ±1 min); keine eigene Schaltfläche für die Extra-Aktion des Planeten Thunder's Edge („Eingriffe → Zusatzzug“ reicht); Schalter Monuments+ in jedem Fall, Funktion nur, falls er Regeln ändert.

| # | Kriterium |
|---|---|
| R1 | Einstellungen aus „Neues Spiel“ geöffnet → Link „Zurück zu Neues Spiel“ statt „Zurück zum Start“; Änderungen wie bisher sofort gespeichert |
| R2 | Zurück in Schritt 3 mit allen Eingaben (Erweiterungen, Spieler, Farben, Völker); Zusammenfassung zeigt die neuen Zeiten |
| R3 | Aus dem Hauptmenü geöffnet: unverändert „Zurück zum Start“ |
| R4 | DE/EN, axe; Browser-Test für den Weg |
| B1 | Wo die Uhr eines Spielers läuft, steht unten links klein seine Bank wie in der Aktionsphase: Strategie-Wahl, Abstimmung, Personen-Timer in Sekundärphase und Agenda-Fenstern |
| B2 | Strategie/Agenda/Fragerunden belasten die Bank nicht – reine Anzeige |
| B3 | Negative Bank rot; bei Startbank 0 ohne Gutschrift („Nur Zeiten“) keine Bank-Anzeige |
| B4 | Browser-Test iPad quer: nichts läuft über |
| E1 | „Eingriffe“ geöffnet → alle Uhren stehen; geschlossen → laufen weiter; Zeit zählt niemandem und nicht als Pause |
| E2 | Ein Eingriff wirkt auf den Stand beim Öffnen des Fensters |
| E3 | Domain-/Web-Tests und Browser-Test mit gesteuerter Uhr |
| X1 | Neues Spiel Schritt 1: Schalter „Monuments+“ (Standard aus), in der Zusammenfassung genannt, im Spiel gespeichert |
| X2 | Alte Spielstände und Exporte ohne das Feld laden weiter (= aus) |

## M8-B – Individuelle Startbank (freigegeben 2026-12-30)

Entscheidungen des Nutzers: Einstellung im Reiter „Zeiten ändern“ aus „Neues Spiel“ Schritt 3; sekundengenau; von Hand geänderte Werte bleiben bei Änderung der normalen Startbank. Ausnahme von Anker 5 („Alle Spieler haben dieselben Zeiten“) nur für die Startbank.

| # | Kriterium |
|---|---|
| B1 | Einstellungen aus „Neues Spiel“: Knopf „Individuell je Spieler“ in der Zeile Startbank; aus dem Hauptmenü nicht vorhanden |
| B2 | Liste aller Spieler (Farbe, Name) mit Eingabe `m:ss`/`h:mm:ss`, sekundengenau, Ziffernblock; vorausgefüllt mit der aktuellen Startbank; 0:00–3:00:00; Ungültiges → Hinweis, nicht übernommen |
| B3 | Normale Startbank geändert → von Hand geänderte Spieler behalten ihren Wert, übrige ziehen nach; „Alle auf Standard“ setzt zurück |
| B4 | Werte gelten nur für dieses neue Spiel (nicht in den allgemeinen Einstellungen); Zusammenfassung Schritt 3 nennt Abweichungen; Spiel startet mit diesen Bänken |
| B5 | Domain: Startbank je Spieler beim Anlegen; Obergrenze/Gutschrift für alle gleich; alte Spielstände laden; ADR zur Ausnahme von Anker 5 |
| B6 | DE/EN, axe; Unit- und Browser-Test |

## M8 – Warnungen und Töne (freigegeben 2026-12-30)

Entscheidungen des Nutzers: Schwellen wie unten; Ton auch bei 0:00; Standardton Sensor-Ping; Wake Lock später (M8-W).

| # | Kriterium |
|---|---|
| W1 | Spielerfläche pulsiert (~1×/s, unter der Anfallsgrenze): Zugzeit ab 0:30, Bank ab 5:00 (nur während die Bank sinkt), Strategie-Wahl ab 1:00, Stimme ab 1:00; Diskussion ab 2:00 als ganzes Feld. „Bewegung reduzieren“ → dauerhaft hervorgehobener Rahmen |
| W2 | Einmaliger Ton: Zugzeit 0:05; Bank 10:00, 5:00, 3:00, 1:00, 0:00; Strategie-Wahl 0:30, 0:00; Stimme 0:30, 0:00; Diskussion 0:30, 0:00 |
| W3 | Ton nur beim Überschreiten bei laufender Uhr, je Zug/Wahl/Stimme/Diskussion einmal; kein nachgeholter Ton nach Pause, Neuladen, Undo oder offenem „Eingriffe“; kein Ton während der Ankündigung und in Fragerunden |
| W4 | Fünf Töne, im Browser erzeugt (keine Audiodateien): Sensor-Ping (Standard), Komm-Signal, Ratsgong, Roter Alarm, Kristall; Auswahl in den Einstellungen mit „Probehören“ |
| W5 | Schalter „Warntöne“ (Standard an) in den Einstellungen und Lautsprecher-Knopf in der Steuerleiste (🔊 / durchgestrichen) schalten dieselbe Einstellung; sofort wirksam, bleibt nach Neuladen; Pulsieren bleibt auch stumm |
| W6 | Warnlogik (Schwellen) rein in der Domain, mit gesteuerter Uhr getestet; Ton und Pulsieren in der Web-App |
| W7 | DE/EN, axe; Browser-Tests: Pulsieren an den Schwellen, Stummschalten, Steuerleiste ohne Überlauf auf dem iPad quer |
| W8 | Abnahme am iPad: Ton kommt, auch mit Stummschalter geprüft und bewertet |

## M8-S – Anpassung an die Bildschirmgröße (freigegeben 2027-01-01)

Anlass: „Als Nächstes“ auf dem iPad des Nutzers unten abgeschnitten. Entscheidung des Nutzers: an die Bildschirmgröße anpassen statt fest verkleinern; gilt auf allen Seiten.

| # | Kriterium |
|---|---|
| S1 | Grundgröße passt sich der Bildschirmgröße an (alle Seiten): iPad Pro 11" quer (1194×834) unverändert 18 px; niedrigere/schmalere Bildschirme gleichmäßig kleiner (Uhr, Logos, Leisten, Knöpfe, Schrift); Untergrenze 14 px |
| S2 | Spielansicht in allen Phasen: „Als Nächstes“ sichtbar, kein Scrollen, nichts abgeschnitten – Layout-Tests auf 1194×834, 1180×820, 1080×810, 1133×744 und 1180×750 (Safari mit Adressleiste) |
| S3 | Logos skalieren mit; Mindestgrößen (Uhr ≥ 16 rem, Logo ≥ 96 px) auf dem iPad Pro unverändert, sonst anteilig |
| S4 | Knöpfe bleiben gut treffbar (≥ ~44 px) |

## M8-T – Töne je Spiel, kein Doppeltipp-Zoom (freigegeben 2027-01-01)

Entscheidungen des Nutzers: 18 Töne aus der Probe-Seite (Favoriten Brücken-Glocke und Holo-Kommunikator, Runde 2 ohne die beiden Varianten, Runde 3); Standard Brücken-Glocke; Ton je Spiel; im Spiel über „Eingriffe → Warnton“ änderbar.

| # | Kriterium |
|---|---|
| T1 | 18 Töne (im Browser erzeugt, wie auf der Probe-Seite): Brücken-Glocke, Holo-Kommunikator, Ratsglocke von Mecatol, Thron des Imperators, Archiv der Wächter, Wurmloch-Resonanz, Naalu-Gedankenruf, Hacan-Handelsruf, Kriegstrommel der Flotte, Imperiale Fanfare, Chor der Lazax, Kampfstation, Reaktorpuls, Hyperraumsprung, Sprungtor-Transponder, Relikt erwacht, Nekro-Signal, Riss der Fracture; die bisherigen fünf entfallen |
| T2 | „Neues Spiel“ Schritt 3: Auswahl des Warntons mit Probehören; vorausgewählt der zuletzt genutzte (sonst Brücken-Glocke) |
| T3 | Ton gilt je Spiel: wird mit dem Spiel gespeichert, beim Fortsetzen wieder dieser Ton; alte Spielstände → Standard |
| T4 | Im Spiel: „Eingriffe → Warnton“ mit Liste; Antippen hört probe und wählt; Uhr steht wie bei allen Eingriffen |
| T5 | Einstellungen: Warntöne an/aus (Gerät) und Standardton für neue Spiele; gespeicherter alter Ton → Brücken-Glocke, an/aus bleibt erhalten |
| Z1 | Doppeltippen zoomt nirgends (`touch-action: manipulation`); im Safari-Tab bleibt Zwei-Finger-Zoom möglich (Barrierefreiheit, axe) |
| Z2 | Installierte App (vom Homescreen, `display-mode: standalone`): Zoom ganz aus – Viewport nicht skalierbar, Zoomgesten abgefangen (Entscheidung des Nutzers 2027-01-01, nach Test am iPad: `touch-action` allein reichte dort nicht) |
| Z3 | Eingabefelder (Text, Auswahl) behalten `touch-action: auto`, damit die Tastatur erscheint |
| T6 | DE/EN, axe; Unit- und Browser-Tests |

## M8-A – Sicherer Bereich (freigegeben 2027-01-01)

Anlass (Test am iPad, installierte App): Statusleiste (Uhrzeit, Datum, Akku) ragt in den Inhalt, es wird gescrollt, Versionsanzeige schwebt über Elementen.

| # | Kriterium |
|---|---|
| A1 | Alle Seiten zeichnen nur im sicheren Bereich: kein Inhalt unter Statusleiste, Home-Balken und seitlichen Rändern (Hintergrund darf durchgehen) |
| A2 | Skalierung nutzt nur die Höhe des sicheren Bereichs; Spielansicht in allen Phasen ohne Scrollen – Tests mit nachgestellter Statusleiste (24 px oben) und Home-Balken (20 px unten) auf allen fünf iPad-Größen |
| A3 | Versionsanzeige schwebt nicht mehr: nur am Seitenende von Startseite und Einstellungen, nicht in der Spielansicht |
| A4 | Spielansicht federt beim Wischen nicht nach (kein Gummiband-Effekt) |
