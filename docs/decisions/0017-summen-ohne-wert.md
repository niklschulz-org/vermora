# 0017 – Summen ohne einen einzigen Wert

**Status:** Gültig

## Kontext

„Kein Wert“ ist etwas anderes als 0 (Testkonzept R1). Die Summen rechneten fehlende Werte als 0 und zeigten auch dann 0,00 €, wenn gar nichts erfasst war, etwa in einem Monat nur mit einer Investition. Die Depot-Linie im Diagramm fiel in Monaten mit leerem Depot auf null.

## Entscheidung

- Monatstabellen: Eine Summe (Depot, Konten, Gesamt) ohne einen einzigen erfassten Wert zeigt „–“. Sobald ein Wert da ist, wird wie bisher addiert; eine eingetragene 0 bleibt 0,00 €.
- Diagramm: Die Depot-Linie hat in Monaten ohne erfassten Depotwert eine Lücke.

## Konsequenzen

- Vor dem ersten Depotstand beginnt die Depot-Linie erst mit dem ersten erfassten Wert.
- Die Gesamtlinie kann in einem Monat ohne Depotwert trotzdem sinken, weil dort nur die Konten zählen.
- Karten und Kennzahlen sind von dieser Entscheidung nicht erfasst.
