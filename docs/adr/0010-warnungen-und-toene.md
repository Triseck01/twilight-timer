# ADR 0010: Warnungen aus der Domain, Töne im Browser erzeugt

Datum: 2026-12-30 · Status: angenommen (M8)

## Kontext
Warnungen (Pulsieren, Töne) an festen Restzeit-Schwellen. Töne dürfen nicht nachgeholt werden (nach Pause, Undo, Neuladen, „Eingriffe“, Hintergrund) und sollen zum Science-Fiction-Thema passen, ohne fremde Klänge.

## Entscheidung
- **Domain `clockWarning(state, nowMs)`** liefert `pulse` und `passed` (Zahl überschrittener Ton-Schwellen). Rein, mit gesteuerter Uhr testbar. Schwelle 0 = Restzeit < 0 (wie die rote Anzeige).
- **Web `Warnings`:** Ton nur, wenn `passed` zwischen zwei Takten steigt, der Spielzustand derselbe Objektwert ist und höchstens 2 s vergangen sind. Jeder Zustandswechsel (Pause, Undo, Eingriff, Laden) setzt also nur die Basis neu.
- **Töne** mit der Web Audio API synthetisiert (5 Varianten in `core/tones.ts`). Keine Audiodateien, keine Lizenzfragen, offline ohne Zusatzgewicht. Der Audio-Kontext wird bei der ersten Berührung freigeschaltet (Safari).
- An/aus und Ton-Auswahl sind eine **Geräte-Einstellung** (`twilight-timer.sound.v1`), nicht Teil der Spielkonfiguration – wirkt sofort, auch im laufenden Spiel.

## Folgen
Ob der Stummschalter des iPads Web-Audio unterdrückt, wird am Gerät geprüft (M8 W8); das Pulsieren warnt unabhängig vom Ton.
