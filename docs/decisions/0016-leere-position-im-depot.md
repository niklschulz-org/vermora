# 0016 – Leere Position neben einem Depotstand

**Status:** Überholt durch ADR 0024

## Ausgangslage

Die Zufallstests ([Testkonzept](../testkonzept.md), Schritt T2) fanden eine Lücke. Eine Position kann in einem Monat nur eine Investition haben (zum Beispiel ein Verkauf), ohne Anteile und Kurs. Steht im Depot zugleich ein Stand einer anderen Position, ging die App uneinheitlich damit um. Im Depotwert zählte die leere Position 0, im Kursgewinn galt sie als „unbekannt“ und der alte Wert blieb stehen. Beispiel: Wert 0 €, Kursgewinn +944,35 €, Einsatz −118,75 €. Die drei Zahlen passten nicht zusammen.

## Entscheidung (15.12.2026)

Eine leere Position neben einem Depotstand wird wie ein unbekannter Wert behandelt. Der Monat ist **unvollständig**, genauso wie bei [ADR 0015](0015-unvollstaendiger-monat.md):

- Eine Position hat eine Lücke, wenn nur Anteile oder nur der Kurs eingetragen ist, **oder** wenn beides fehlt, obwohl im Depot eine andere Position einen Stand hat.
- Ein Monat mit Lücke lässt sich nicht speichern (Maske und Datenschicht, mit Meldung, welche Position was braucht). Aus älteren Daten oder einer Sicherung bleibt er lesbar, zählt aber nicht in die Berechnungen. Ausgenommen sind Änderungen, die eine schon vorhandene Lücke nicht verändern, damit sich dort weiter eine Investition erfassen lässt.
- Ohne Depotstand im Monat bleibt alles erlaubt: leeres Depot, reine Investitionen, Positionen nur mit Investition. Eine Position mit 0 Anteilen und einem Kurs ist ein Stand.
- Die Regel steht an einer Stelle (`luckenImDepot`) und gilt für Berechnung, Maske und Datenschicht gleich.

## Folgen

- Wer in einem Monat mit Depotstand etwas bei einer Position verbucht (zum Beispiel einen Verkauf), trägt dort auch Anteile und Kurs ein (nach einem Totalverkauf 0 Anteile und den Kurs).
- Eine Investition ohne Stand für **alle** Positionen eines Monats bleibt möglich, zum Beispiel ein Kauf Anfang des Monats, bevor der Stand feststeht.
- Wert = Einsatz + Kursgewinn stimmt damit für jede Position (abzüglich einer Investition, deren Kursgewinn noch nachgeholt wird). Die Zufallstests prüfen das.
