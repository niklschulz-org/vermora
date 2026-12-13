# 0013 – CSV-Format je Konto

**Status:** Gültig

## Ausgangslage

Der CSV-Abgleich kannte nur die Spalten eines Bank-Exports („Wertstellung“, „Betrag (€)“). Bei einem Bankwechsel hätte der Code geändert werden müssen.

## Entscheidung

- Jedes Konto kann ein eigenes Format speichern: Datumsspalte, Betragsspalte, Trennzeichen, Reihenfolge im Datum, Dezimalzeichen. Eingerichtet wird es unter „Einstellungen“ beim Konto anhand eines Beispiel-Exports.
- Ohne eigenes Format gilt die bisherige Erkennung unverändert.
- Das Format liegt am Konto, steht damit in der Sicherung und braucht weder eine neue Datenbank-Version noch eine neue Backup-Formatversion.
- Aus der Beispieldatei werden nur die Spaltennamen gespeichert, keine Umsätze.
- Lieber abbrechen als falsch rechnen: Ist ein Betrag des Zielmonats nicht lesbar oder passt kein Datum zum Format, wird nichts berechnet.

## Verworfen

- Feste Profile je Bank: Jede neue Bank bräuchte eine Codeänderung.
- Nur automatisch raten: kann unbemerkt die falsche Spalte nehmen.

## Grenzen

- Nur eine Betragsspalte mit Vorzeichen, keine getrennten Spalten für Soll und Haben.
- Die Datei braucht eine Kopfzeile mit Spaltennamen.
