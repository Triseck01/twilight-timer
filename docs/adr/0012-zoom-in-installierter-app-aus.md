# ADR 0012: Zoom in der installierten App ganz aus

Datum: 2027-01-01 · Status: angenommen (Entscheidung des Nutzers, M8-T Z2)

## Kontext
Doppeltippen zoomte in der vom Homescreen gestarteten App weiter – auch mit `touch-action: manipulation` auf allen Elementen (am iPad geprüft, Version `fa9252e`). Andere Projekte berichten dasselbe für installierte Web-Apps.

## Entscheidung
- Nur im Modus `display-mode: standalone` (bzw. `navigator.standalone`): Viewport `maximum-scale=1, user-scalable=no` und nicht passive Listener, die `gesturestart/-change/-end` abfangen (`core/zoom-lock.ts`, beim App-Start).
- Im Safari-Tab bleibt der Viewport skalierbar (Zwei-Finger-Zoom für Barrierefreiheit, axe-Regel `meta-viewport`).
- `touch-action: manipulation` bleibt auf allen Elementen außer Eingabefeldern (`touch-action: auto`, sonst erscheint in installierten Apps teils keine Tastatur).

## Folgen
In der installierten App gibt es keinen Zoom mehr. Die axe-Prüfung läuft im Browser-Modus und bleibt gültig. Ob iPadOS die Sperre in der installierten App vollständig respektiert, zeigt nur der Test am Gerät.
