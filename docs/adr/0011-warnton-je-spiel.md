# ADR 0011: Warnton je Spiel, gespeichert neben dem Spielstand

Datum: 2027-01-01 · Status: angenommen (Entscheidung des Nutzers, M8-T)

## Kontext
Der Nutzer will den Warnton beim Anlegen eines Spiels wählen und im Spiel über „Eingriffe“ ändern. Der Ton soll beim Fortsetzen wieder gelten.

## Entscheidung
- Der Ton liegt **nicht** im Spielstand der Domain, sondern als eigener Eintrag `twilight-timer.tone.v1.<spielId>` im Spielspeicher (`GAME_STORAGE`). Er ist Bedienung, kein Spielereignis: kein Undo-Schritt, keine Prüfung durch `parseSavedGame`, kein neues Speicherformat.
- `GameSession.setTone` setzt den Ton des geladenen Spiels und merkt ihn als Standard für neue Spiele (`SoundPrefs`). Fehlt der Eintrag (alte Spiele, Import), gilt der Standardton. Löschen entfernt den Eintrag.
- An/aus bleibt eine Geräte-Einstellung (ADR 0010).

## Folgen
Export/Import trägt den Ton nicht mit; importierte Spiele nutzen den Standardton.
