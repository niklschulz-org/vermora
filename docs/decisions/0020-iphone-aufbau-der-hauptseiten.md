# ADR 0020: Aufbau der Hauptseiten am iPhone

**Status:** Gültig

## Kontext

Am iPhone waren Übersicht, Konten und Depot die Mac-Seiten in schmal: viele einzelne Karten, breite Tabellen, langes Scrollen. Vorlage für die neue Form ist ein abgestimmter Entwurf (Plan 7.9).

## Entscheidung

- Die Reihenfolge im Depot ist auf beiden Geräten Depotwert, Entwicklung, Rendite, Positionen, Monatsübersicht.
- Nur am iPhone: Konten als Zeilen einer Karte; Positionen gemeinsam in einer Karte mit „Investiert“ und „Kursgewinn“, ohne die Positionstabelle; Monatsübersicht zugeklappt, neuester Monat oben, je Monat aufklappbar.
- Die Diagramme der Übersicht stehen untereinander.
- Wo sich der Aufbau unterscheidet, entscheidet `useIstIPhone` (dieselbe Grenze von 767 px wie in den Stildateien); reines Aussehen bleibt in `iphone.css`.

## Folgen

- Am iPhone gibt es keine Gesamtzeile der Positionen mehr; die Summen stehen in „Rendite“ und in der Kopfzahl.
- Änderungen an Monatsübersicht und Positionen müssen in beiden Breiten geprüft werden.
