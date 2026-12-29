# 0023 – Gesamtvermögen ab einem Wert

**Status:** Gültig

## Ausgangslage

Ein Monat zählte für das Gesamtvermögen nur, wenn er Kontowerte oder einen vollständigen Depotstand hatte; ein Monat mit einer Lücke im Depot zählte gar nicht ([ADR 0015](0015-unvollstaendiger-monat.md), [ADR 0016](0016-leere-position-im-depot.md)). Die Übersicht blieb dadurch leer oder zeigte einen älteren Stand.

## Entscheidung (29.12.2026)

- Sobald in einem Monat ein einziger Wert eingetragen ist, werden Gesamtvermögen, Kontostand und Depotstand aus den vorhandenen Werten dieses Monats berechnet.
- Eine Depotposition hat nur mit Anteilen **und** Kurs einen Wert.
- Fehlende Werte werden nicht aus früheren Monaten übernommen.
- Ein Monat ganz ohne Wert (nur Investitionen) zählt weiterhin nicht.
- Speichern bleibt unverändert: Bei Depotpositionen gehören Anteile und Kurs zusammen.

## Folgen

- Ist ein Monat erst zum Teil erfasst, liegt das Gesamtvermögen so lange niedriger; Vormonatsvergleich und Diagramme zeigen entsprechend einen Knick. Das wurde mit Testmonaten geprüft und bewusst so belassen.
- Ältere Monate mit Lücken (aus alten Daten oder einer Sicherung) zählen jetzt mit.
- Bei einer Position ohne Anteile oder Kurs passen Wert, Einsatz und Kursgewinn in diesem Monat nicht zusammen (die in ADR 0016 beschriebene Abweichung): Der Wert zählt 0, der Kursgewinn bleibt beim letzten bekannten Stand. Das betrifft nur alte Daten, neu speichern lässt sich so ein Monat nicht.
