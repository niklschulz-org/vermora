# 0015 – Unvollständiger Monat im Depot

**Status:** Teilweise überholt durch ADR 0023 (die Speicherregel gilt weiter, ausgeschlossen werden solche Monate nicht mehr)

## Ausgangslage

Eine Position konnte mit Anteilen, aber ohne Kurs gespeichert werden (oder umgekehrt). Sie zählte dann im Depotwert als 0 €. Das Depot sank scheinbar, und die App zeigte einen Verlust, der keiner war.

## Entscheidung

- Bei jeder Position gehören Anteile und Kurs zusammen: beides eintragen oder beides leer lassen. Sonst lässt sich der Bestand nicht speichern (Maske und Datenschicht).
- Konten dürfen leer bleiben, das Depot darf insgesamt leer sein, eine Position darf nur eine Investition haben.
- Ein Monat, in dem das Depot trotzdem unvollständig ist (z. B. aus einer älteren Sicherung), zählt nicht in die Berechnungen: nicht im Diagramm, nicht im Vormonatsvergleich, nicht im Gesamtvermögen. Seine Konten-Werte erscheinen weiter im Konten-Tab. In den Tabellen steht für Depot und Gesamt „–“.
- Eine Investition in einem solchen Monat zählt sofort; der Kursgewinn wird mit dem nächsten vollständigen Monat nachgeholt.
- Eine Sicherung mit unvollständigem Monat lässt sich weiter einlesen, die Werte bleiben unverändert. In einem solchen Monat darf man weiter eine Investition erfassen, solange die vorhandene Lücke nicht verändert wird.

## Folgen

Wer einen Kurs nicht kennt, lässt die Position leer oder trägt den letzten bekannten Kurs ein.
