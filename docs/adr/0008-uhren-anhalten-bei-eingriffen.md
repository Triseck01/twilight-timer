# ADR 0008: Uhren anhalten, solange „Eingriffe“ offen ist – ohne Pause

Datum: 2026-12-24 · Status: angenommen (M7-V, Wunsch des Nutzers nach dem Testspiel)

## Kontext
Während das Fenster „Eingriffe“ offen war, lief die Uhr des Spielers weiter. Ein Eingriff ist Tischorganisation und soll niemandem Zeit kosten. Eine echte Pause (`pause`/`resume`) schied aus: Sie würde das Pause-Fenster zeigen, in der Pausenstatistik auftauchen und Eingriffe sperren (`PAUSED`).

## Entscheidung
- **Web:** `GameSession.hold()` beim Öffnen, `release()` beim Schließen. Während `hold` gilt eine eingefrorene Zeit für Anzeige (`Ticker.freeze`) **und** Ereignisse → ein Eingriff wirkt auf den Stand beim Öffnen.
- **Domain:** `skipTime(history, fromMs, toMs)` verschiebt die Uhr des aktuellen Schritts wie beim Undo-Rebase (ADR 0005): Stand bei `fromMs`, weiter ab `toMs`. Kein Verlaufseintrag, keine Pause, Pausenstatus bleibt.
- Verlassen der Spielansicht bei offenem Fenster: Pause ab dem Öffnen.

## Folgen
- Kein neues Feld im Spielstand. Wird die App bei offenem Fenster neu geladen, ist das Anhalten verloren: Die Zeit seit dem Öffnen läuft dann normal bzw. wird nach > 5 min Abwesenheit zur Pause (M7/P3).
- Abgeleitete Timer (Bedenkzeit `askedAtMs`, Ankündigung mit negativer Uhr) gelten automatisch mit, weil sie in Koordinaten der Schritt-Uhr liegen.
