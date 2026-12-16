# 0014 – Eine Regel für die Zahleneingabe

**Status:** Gültig

## Ausgangslage

Die Eingabemasken lasen „1.500“ als 1,5, der Rebalancing-Rechner als 1500. Grund: Die Masken füllten gespeicherte Werte mit Punkt vor.

## Entscheidung

- Eine Funktion (`parseNum` in `src/lib/eingabeHelpers.ts`) für alle Felder; der Rechner nutzt sie mit.
- Komma ist das Dezimalzeichen, davor sind Tausenderpunkte in Dreiergruppen erlaubt.
- Ohne Komma zählen gültige Dreiergruppen als Tausender („1.500“ → 1500), sonst ist der Punkt Dezimalzeichen („12.5“, „0.500“).
- Felder werden immer mit Komma vorausgefüllt (`alsEingabe`).
- Ergänzt am 16.12.2026: Gültig sind nur Ziffern, ein Vorzeichen, Komma und Punkt. „1e3“, „0x10“ oder „Infinity“ ergeben eine Fehlermeldung (vorher wurden sie als Zahl gelesen, „Infinity“ sogar still als „kein Wert“ gespeichert).

## Folgen

Wer Nachkommastellen mit Punkt tippt und genau drei Stellen meint („1.234“ Anteile), muss ein Komma verwenden. Bereits gespeicherte Werte ändern sich nicht.
