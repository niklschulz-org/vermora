# 0012 – Design-System: eine Beschreibung, gemeinsame Bausteine, automatische Prüfung

**Status:** Gültig

## Kontext

Die Grundlagen aus [ADR 0009](0009-layout-grundsaetze.md) standen, Regeln zu Knöpfen, Zahlen und Bausteinen gab es aber nur im Code und im Änderungsprotokoll. Einiges war mehrfach nachgebaut.

## Entscheidung

- [Design-System](../design-system.md) ist die verbindliche Beschreibung von Tokens, Bausteinen und Regeln.
- Alle Werte, auch Zeilenhöhen, Buchstabenabstände, Ebenen und Höhen, sind Tokens in `src/styles/tokens.css`. Das Stylesheet ist nach Themen in Dateien geteilt, die `src/styles/global.css` einbindet.
- Wiederholtes wird ein Baustein in `src/components/`. Knöpfe bleiben CSS-Klassen.
- `tests/designSystem.test.js` meldet Einzelwerte und unbekannte Variablen.
- Sichtbare Änderungen beim Vereinheitlichen werden einzeln abgestimmt.

## Konsequenzen

- Eine Gestaltungsänderung hat eine Stelle, an der sie beschrieben ist, und eine, an der sie umgesetzt wird.
- Die Prüfung erfasst keine Breiten und Höhen einzelner Teile; diese bleiben, wo sie gebraucht werden.
