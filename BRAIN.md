# BRAIN.md – Semantisches Gedächtnis

> **Zweck:** Verdichtete, überprüfte Erkenntnisse, die über Sitzungen hinweg gelten. Ein Eintrag pro Fakt, mit Datum und Beleg. Falsch gewordene Einträge löschen statt ergänzen. Max. ~80 Zeilen.

## Toolchain (Stand 2026-11-06)
- **Node 26.13.0 LTS** via Homebrew (`brew upgrade node`; Formel `node` = 26, Alias `node@26`). Node 25 ist EOL (2026-06-01) und wird von Angular 22 abgelehnt (`^22.22.3 || ^24.15.0 || >=26`).
- **npm 11.20:** `devEngines` mit `onFail: "error"` bricht `npm install` **und** `npm ci` mit `EBADDEVENGINES` ab – mit Node 25 geprüft.
- **npm 11.20 blockiert Install-Skripte**, bis man sie freigibt (`npm install-scripts ls/approve`). Offen (Stand M0b): `esbuild`, `lmdb`, `@parcel/watcher`, `fsevents`, `msgpackr-extract`. Build, Tests und Icons laufen ohne (vorgefertigte Binärdateien über optionale Abhängigkeiten) → bewusst **nicht** freigegeben.
- Corepack wird seit Node 25 nicht mehr mitgeliefert → npm statt pnpm.
- **TypeScript 6.0.3** gepinnt (ADR 0002). TS 6 hat `strict: true` als Standard.
- Angular 22.2: Framework-Pakete 22.2.4, CLI/Build 22.2.6. Angular 23 erst ~Juni 2027.

## Angular
- `ng new --ai-config=claude-code` erzeugt `CLAUDE.md` mit offiziellen Best Practices → `apps/web/CLAUDE.md` (nicht von Hand umschreiben; bei Angular-Updates neu erzeugen und vergleichen).
- `ng new` erzeugt außerdem `.mcp.json` (Angular-CLI-MCP-Server); bewusst noch nicht übernommen – bei Bedarf im Root ergänzen.
- Standard in v22: standalone, zoneless, OnPush, Vitest als Testrunner (`@angular/build:unit-test`, jsdom).
- **Direkter Import von TS-Quellcode aus `packages/domain` funktioniert** in `ng build` und `ng test` (geprüft 2026-11-06). Kein Build-Schritt für `domain` nötig.
- `angular.json` liegt in `apps/web`; `$schema` zeigt auf `../../node_modules/…` (Pakete werden ins Root gehoben).

## PWA (M0b)
- **CSP ohne `unsafe-inline` für Skripte** braucht `optimization.styles.inlineCritical: false` – sonst setzt Angular `onload="this.media='all'"` an den Stylesheet-Link. `style-src` braucht `'unsafe-inline'` (Komponenten-Styles als `<style>`).
- Build-Version per `define` (`BUILD_VERSION`): Standard `"dev"` in `angular.json`, überschrieben im Build-Skript aus der Umgebungsvariable; `turbo.json` führt `BUILD_VERSION` als `env`, sonst liefert der Turbo-Cache eine alte Version. Deklaration: `apps/web/src/build-version.d.ts`.
- Tests mit Komponenten, die `SwUpdate` nutzen: `provideServiceWorker('ngsw-worker.js', { enabled: false })` im TestBed.
- Angular-SW versioniert über Datei-Hashes (`ngsw.json`) – **kein manuelles Hochzählen** einer Cache-Version nötig (Konzept §7.2/§10 dadurch überholt).
- Icons: Quelle `apps/web/public/icons/icon.svg`, PNGs mit `node scripts/generate-icons.mjs` (`@resvg/resvg-js`) erzeugen und committen.
- Produktions-Build hat `baseHref: /twilight-timer/`; Manifest nutzt `./` für `start_url`/`scope`.

## Domain (M1)
- Modellentscheidungen und Modulkarte: `packages/domain/CLAUDE.md` (dort pflegen, hier nicht duplizieren).
- `lib: ES2022` ohne DOM/Node-Typen → kein `structuredClone` in Domain-Tests; JSON-Kopie nutzen.
- `Omit<Union, K>` kollabiert die Union; für Ereignisse ohne `atMs` eine verteilte Variante nutzen (`full-game.spec.ts`).
- Testgüte per Hand-Mutation geprüft (2026-11-06): 9 eingebaute Fehler (Bank-Abschneiden, Pass-Gutschrift, Undo-Zeit, Abstimmungs-/Initiativreihenfolge, Pause, Handelswaren, Redo-Zweig) wurden alle erkannt.

## Web (M2)
- `@Service()` (Angular 22) funktioniert mit `inject()` in Feldinitialisierern; `SettingsStore` nutzt es.
- `localStorage` nur über das Token `STORAGE` (`core/storage.ts`), Zugriffe in try/catch; Daten immer mit `parseConfig` (domain) prüfen.
- Playwright testet den **Produktions-Build** unter `/twilight-timer/` über `e2e/static-server.mjs` (nur 127.0.0.1, SPA-Fallback wie Pages, Pfad-Traversal-Schutz); Service Worker im Test blockiert. Kein Dev-Server nötig.
- axe-Prüfung (`e2e/fixtures.ts`) fand bei Probe einen zu schwachen Kontrast sofort → Farben nur über Tokens in `styles.scss` ändern.
- Turbo bricht bei einem Fehler alle laufenden Tasks ab (`⊘ Building...`) – Ursache steht beim zuerst gescheiterten Task.

## Völker und Logos (M2)
- Deutsche Namen der 30 offiziellen Völker aus offiziellen Asmodee-PDFs (Codex II Karten, Regelheft, LRR DE, Codex III, Thunder's Edge) – Belege in docs/planning/07.
- Logos: Fandom-Bilder-CDN (`static.wikia.nocookie.net`) blockt automatische Downloads per Cloudflare-Prüfung; Umgehen ist nicht zulässig. Keine der Dateien hat eine freie Lizenz.
- `exactOptionalPropertyTypes`: optionales Feld weglassen statt `undefined` setzen.

## Sprache (M2-L)
- `t` aus `I18n` liest das Sprach-Signal → Vorlagen aktualisieren sich beim Umschalten ohne Pipe. Komponenten: `protected readonly t = inject(I18n).t`.
- Tests: `localStorage` von jsdom bleibt innerhalb einer Testdatei bestehen → bei Sprachtests `localStorage.clear()` in `beforeEach` oder `STORAGE` auf `null` setzen.
- Vorlagen-Scanner: Tag-Erkennung muss Anführungszeichen beachten (`[disabled]="a >= b"`).

## Spielansicht (M3)
- Live-Anzeige über `Ticker` (Signal `now`, 4×/s + `visibilitychange`); Zeitquelle `NOW`-Token, in Tests ersetzt (`game/game-test-helpers.ts`). Ereignisse bekommen den Zeitstempel in `GameSession.dispatch`.
- **Restzeit rundet vom Nullpunkt weg** (`Countdown`): 5:00 die erste volle Sekunde, „0:00“ erst bei Ablauf, Überzeit sofort „-0:01“. Hochzählende Anzeigen (Pause, Sekundär) runden ab (`formatDuration`).
- axe-Regel `label-content-name-mismatch` (WCAG 2.5.3): `aria-label` muss den sichtbaren Text enthalten – bei Knöpfen mit vollständigem sichtbarem Text kein `aria-label` setzen.
- Playwright `page.clock.install()` + `runFor()`: Zeit läuft echt weiter → Erwartungen mit kleiner Toleranz (Regex). Nicht `pauseAt`, sonst stehen auch Angulars Zeitgeber.
- Abfragen innerhalb der Spielansicht (z. B. Kartenwahl) als nicht-modaler Dialog über der Hauptspalte – die Pause-Spalte muss erreichbar bleiben. Fokus über `ElementRef` der Komponente setzen, nicht über das globale `document`.
- Spielerfarbe als Fläche: Hintergrund `color-mix(… 22 %, bg)` + Rahmen in voller Farbe, Text bleibt hell (Kontrast für alle 8 Farben).

## Aktionsphase (M4)
- Große Uhr: Zugzeit; danach Bank live (`clockView.bankMs`), rot erst bei Bank < 0. Tisch-Timer der Sekundärphase: `Countdown mode="up"` (rundet ab, nie rot).
- Layout-Regel: Bedienelemente einer Phase müssen auf dem iPad quer ohne Scrollen sichtbar sein → Browser-Test `e2e/action-layout.e2e.ts` (fand abgeschnittenen „Rest: alle Nein“).
- Test-Hilfen: `toActionPhase`, `at(session, ms, event)` in `game/game-test-helpers.ts`.

## Spielende (M6)
- Siegerfeier: Dauer über Token `CELEBRATION_MS` (Standard 5000) – in Tests verkürzen statt `vi.useFakeTimers()`: gefälschte Zeitgeber legen auch Angulars Scheduler lahm, und ein abgebrochener Test hinterlässt sie für die folgenden.
- Testdateien teilen sich `localStorage` (jsdom): Wer die Sprache auf Englisch stellt, räumt in `afterEach` auf.
- Ein Element darf nur ein `data-testid` haben – `[attr.data-testid]` überschreibt das statische Attribut.
- Logos sind ~55 px; groß angezeigt (Feier, 160 px) leicht unscharf → bessere Originale per Importskript nachlegen.

## Speichern (M7)
- Schlüssel: `twilight-timer.games.v1` (Index), `twilight-timer.game.v1.<id>` (SavedGame), `twilight-timer.seen.v1.<id>` (letzte Aktivität), `twilight-timer.active.v1` (geladenes Spiel). Spielstände über Token `GAME_STORAGE` (Tests: `memoryStorage()` je Test, getrennt von der Sprache in `STORAGE`).
- Jede Änderung wird in `GameSession.commit` gespeichert; Herzschlag alle 5 s + bei `visibilitychange`. Abwesenheit > `ABSENCE_MS` (5 min) → Pause ab letzter Aktivität (auch beim Laden aus der Liste).
- Beendete Spiele werden kompakt (nur Endstand) gespeichert → nach Neuladen kein „Zurück ins Spiel“.
- Abdeckungsschwelle (95 %) schlug beim neuen Prüfer an (93,9 %), weil Zufallspartien selten über die Strategiephase kommen → gezielte Zustände je Schrittart testen.
- Playwright: Abwesenheit testen mit `page.close()` + `context.newPage()` und späterer `clock.install`-Zeit (localStorage bleibt im Kontext).

## Fragerunden (M7-W)
- Abgeleitete Timer statt neuer Uhren: Zeitpunkt in Tisch-Timer-Koordinaten speichern (`askedAtMs`) → Pause/Undo-Rebase der Schritt-Uhr gilt automatisch mit. Neue Statistikfelder in `parseSavedGame` migrieren, sonst laden alte Spielstände auf dem iPad nicht.

## Querformat (M7-UI)
- Grundschrift ist **18 px** → 1 rem = 18 px (16 rem Uhr = 288 px). Messungen in Tests immer durch die rem-Größe teilen.
- Große Uhr nur **übereinander** mit Name/Volk (Kopfzeile mit 96-px-Logo, darunter Uhr); nebeneinander bleibt für den Volksnamen zu wenig Breite.
- Grid-Spalten mit langen Wörtern: `minmax(0, 1fr)`, sonst schiebt „Construction“ die Hauptspalte unter die Steuerleiste.
- Klassenname `.active` gibt es für die Spielerfläche **und** `.chip.active` → Selektor `section.active`.
- Rechte Steuerleiste ist der knappste Platz (Aktion: 8-rem-Knopf + Passen + Hinweis + Pause + 5 Knöpfe). Jede neue Schaltfläche dort mit `e2e/landscape.e2e.ts` prüfen.
- U1-Prüfung misst nur Blätter und umrandete Flächen; gestreckte Hüllen (`flex: 1`) würden jede Leere verdecken.

## Agenda und Ankündigung (M7-A/M7-T)
- Vorlauf als negative Uhr (`baseMs < 0`) statt eigenem Zustand: Pause, Undo-Rebase und Speichern funktionieren unverändert. Nur Abrechnung/Anzeige klemmen auf ≥ 0.
- Overlay-Komponenten **außerhalb** des Seiten-Grids einhängen – ein leeres Host-Element im Grid erzeugt eine Zeile samt `gap` und verkürzt die Hauptspalte.
- Browser-Tests setzen per `withoutAnnouncement` (Init-Skript) Einstellungen mit Ankündigung 0 – sonst verdeckt die 8-s-Ankündigung jeden Klick. Der Ablauf mit Ankündigung hat einen eigenen Test (`e2e/announce.e2e.ts`).
- Layout-Test prüft zusätzlich, dass nichts über die Hauptspalte hinausragt (fand den Ziffernblock neben der 16-rem-Uhr).

## Verbesserungen nach dem Testspiel (M7-V)
- „Eingriffe“ hält die Uhren per `GameSession.hold/release` an (eingefrorene Zeit + Domain `skipTime`), nicht per Pause → ADR 0008.
- Neue Variante im Spielstand (`variants.monuments`): Prüfer akzeptiert alte Schlüsselmenge **oder** neue, `migrate` ergänzt `false`. Muster für künftige Felder in `variants`.
- Rückweg Einstellungen → Neues Spiel per Query (`?von=neues-spiel` → `?fortsetzen=1`); Eingaben im `NewGameDraftStore` (nur Arbeitsspeicher), ohne `fortsetzen` frisch.
- Bank-Zeile in den Frage-Flächen (Sekundär, Agenda-Fenster) **in der Knopfzeile** links – eine eigene Zeile darunter ließ die Sekundärphase auf dem iPad quer 30 px scrollen (Layout-Test fand es).
- Thunder's Edge / Monuments+: Recherche und offene Punkte in `docs/planning/08-thunders-edge-monuments.md`. Regelheft-PDFs mit `pdftotext` (poppler, per Homebrew) lesbar; Kartentexte sind oft nur Bilder → Seiten mit dem Read-Tool ansehen. Scribd liefert keinen Text aus.

## Warnungen und Startbank (M8/M8-B)
- Ton nur bei steigendem `passed` zwischen zwei Takten mit **identischem Zustandsobjekt** und ≤ 2 s Abstand → kein Nachholen nach Pause/Undo/Laden/„Eingriffe“/Hintergrund (ADR 0010). Tests: `TestBed.tick()` nach `Ticker.refresh()`, Uhr in 250-ms-Schritten.
- Töne im Browser-Test zählen: `AudioContext.prototype.createOscillator` per Init-Skript umhüllen (`e2e/warnings.e2e.ts`).
- Pulsieren als **Innenschatten** (`.pulse` in `styles.scss`) – ragt nicht über die Fläche hinaus, Layout-Tests bleiben gültig; Schlüsselbilder enthalten den Rand `--player-edge`, weil die Animation `box-shadow` überschreibt.
- Startbank je Spieler braucht kein neues Speicherformat (`bankMs` je Spieler) → ADR 0009.
- Nach `navigateByUrl` im Browser-Test auf ein Element der Zielseite warten – der 8-Spieler-Test maß sonst gelegentlich die alte Seite.

## Bildschirmgröße und Töne (M8-S/M8-T)
- Grundgröße: `clamp(14px, min(18px − (834px − 100dvh)·0,028, 100vw·18/1194), 18px)` in `styles.scss`. Rein proportional zur Höhe reichte nicht (iPad mini 744 px: 11 px Scrollen), weil Rahmen/Abstände teils in px sind.
- Logos skalieren über `FactionBadge` (`size` = px bei 18 px → `size/18 rem`). Layout-Tests laufen auf fünf Größen (`SIZES` in `e2e/landscape.e2e.ts`); Messungen in rem brauchen Toleranz (15,99 statt 16).
- Doppeltipp-Zoom aus per `touch-action: manipulation` auf **allen** Elementen (`*`): nicht vererbt, Safari wertet es nur bis zum nächsten Scrollbereich aus – nur auf `html` zoomte es am iPad weiter (2027-01-01). Auch das reichte in der **installierten** App nicht → dort Viewport-Sperre + Gesten abfangen (ADR 0012, `core/zoom-lock.ts`); Eingabefelder `touch-action: auto` (Tastatur). Standalone im Browser-Test per Init-Skript (`matchMedia` überschreiben) nachstellen.
- 18 Töne in `core/tones.ts` (von der Probe-Seite übernommen, Artefakt „Twilight Timer Tonproben“); Ton je Spiel → ADR 0011.

## Sicherer Bereich (M8-A)
- Statusleiste `black-translucent` + `viewport-fit=cover` → App zeichnet bis unter Uhrzeit/Akku. Ränder nur über `--safe-top/-right/-bottom/-left` (aus `env(safe-area-inset-*)`, `styles.scss`); Skalierung rechnet mit `--safe-height`. Browser-Tests stellen die Ränder per `simulateSafeArea` nach (24/20 px) – ohne das waren die Layout-Tests grün, das iPad scrollte trotzdem.
- Versionsanzeige nur noch in `VersionFooter` (Start, Einstellungen) → steckt in nachgeladenen Dateien; Live-Prüfung der Version daher über alle `*.js`, nicht nur `main-*.js`.

## Veröffentlichung
- GitHub Pages brach am 2026-11-06 mehrfach mit „Deployment cancelled“ ab (Statusseite grün); Neustart nur des Deploy-Jobs half nicht sofort. Vor jedem Neustart doppelte Pages-Artefakte des Laufs löschen. CI ist per „Run workflow“ (workflow_dispatch) manuell startbar.
- macOS hat kein `timeout`-Kommando → Überwachen per Schleife mit `sleep`.

## Claude Code
- **Commit/Push nur nach erfolgreichem `verify`** – Befehle mit `npm run verify && git commit …` verketten, nie über `grep`/`;` (2026-11-06: fehlerhafter Commit `9126657` gepusht; CI hat die Veröffentlichung verhindert).
- angular-eslint verlangt bei `(click)` auf Nicht-Knöpfen Tastatur + Fokus → Hintergrundflächen als `<button tabindex="-1">` mit `aria-label`.
- Hook mit Exit 2 blockiert **vor** den Permission-Regeln, auch gegen `allow` (code.claude.com/docs/en/permissions).
- Pfadregeln: `Edit(/docs/**)` = relativ zum Projektroot (Ort der Settings-Datei); `ask` hat Vorrang vor `allow`.
- Neue Subagent-Dateien in `.claude/agents/` sind erst in einer neuen Sitzung als `subagent_type` verfügbar.

## Hosting
- Live: https://triseck01.github.io/twilight-timer/ (Pages-Quelle „GitHub Actions“, erster Deploy 2026-11-06, `ad38a44`).
- Git-Push über HTTPS mit repo-lokalem Credential-Helper `!gh auth git-credential` (kein SSH-Key vorhanden; Schlüsselbund hatte veralteten Zugang). Push von Workflow-Dateien braucht den `gh`-Scope `workflow`.
- CI-Hinweise: macOS-arm64-Runner können länger in der Warteschlange stehen; `ubuntu-latest` wechselt ab 2026-10-19 auf Ubuntu 26.
- GitHub Pages erlaubt keine eigenen HTTP-Header → CSP nur per `<meta>`.
- Repo muss bei kostenlosem Konto öffentlich sein.
