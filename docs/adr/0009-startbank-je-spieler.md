# ADR 0009: Startbank je Spieler (Ausnahme von Anker 5)

Datum: 2026-12-30 · Status: angenommen (Entscheidung des Nutzers, M8-B)

## Kontext
Anker 5 (AGENTS.md) lautet „Alle Spieler haben dieselben Zeiten“. Der Nutzer möchte unterschiedliche Startbänke, zum Beispiel als Vorteil für neue Spieler.

## Entscheidung
- Nur die **Startbank** darf je Spieler abweichen. Zugzeit, Wahl-, Stimm- und Diskussionszeit, Obergrenze und Gutschrift bleiben eine gemeinsame Konfiguration.
- `GameSetup.startBankSec` (optional, Spieler-ID → Sekunden, 0–10 800) wird beim Anlegen geprüft. Der Spielstand speichert `bankMs` ohnehin je Spieler → **kein neues Speicherformat**, alte Spielstände laden unverändert.
- Eingabe im Reiter „Zeiten ändern“ aus „Neues Spiel“, gilt nur für dieses Spiel (Entwurf im Arbeitsspeicher, nicht in den allgemeinen Einstellungen).

## Folgen
Anker 5 gilt mit dieser Ausnahme. Statistik (Tiefststand der Bank) startet je Spieler bei seiner Startbank.
