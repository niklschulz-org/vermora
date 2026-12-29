# 0024 – Investition ohne Bestand speichern

**Status:** Gültig

## Ausgangslage

Nach [ADR 0016](0016-leere-position-im-depot.md) ließ sich eine Investition nicht speichern, wenn im Monat schon ein Depotstand stand und genau dieser Position Anteile und Kurs fehlten. Wer einen Kauf erfassen wollte, musste zuerst den Bestand nachtragen.

## Entscheidung (29.12.2026)

Investitionen lassen sich immer speichern. Eine Position ohne Anteile und ohne Kurs ist keine Lücke, egal ob sie eine Investition hat. Gesperrt bleibt nur, wenn von Anteilen und Kurs genau eines eingetragen ist ([ADR 0015](0015-unvollstaendiger-monat.md)).

## Folgen

- Die Änderung zum Vormonat ist unberührt: Sie ist Stand minus Vormonatsstand, ohne Investitionen.
- Der Kursgewinn der Position wird erst gemessen, wenn wieder ein Wert eingetragen ist; die Investition zählt sofort zum Einsatz.
- Bis dahin fehlt die Position im Depotwert, Wert und „Einsatz + Kursgewinn“ können so lange voneinander abweichen.
