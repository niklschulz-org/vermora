# 0006 – Datenmodell: eine Zeile je Wert, UUIDs, Zeitstempel

**Status:** Gültig (in der Datenschicht umgesetzt; die App nutzt sie ab Phase 3 Teil 2)

## Kontext

Die alte App speichert einen Datensatz je Monat mit verschachtelten Werten; IDs werden aus Namen abgeleitet. Für eine spätere Synchronisation ist das ungünstig: Zwei Geräte erzeugen gleiche IDs, und ganze Monate überschreiben sich gegenseitig.

## Entscheidung

| Tabelle | Felder |
|---|---|
| `konten` | `id` (UUID), `name`, `aktiv`, `reihenfolge`, `icon`, `farbe`, `link` |
| `positionen` | `id` (UUID), `name`, `kuerzel`, `aktiv`, `reihenfolge`, `icon`, `farbe`, `zielAnteil` |
| `kontostaende` | `id` = Monat + Konto, `monat` (`JJJJ-MM`), `kontoId`, `betrag` |
| `depotstaende` | `id` = Monat + Position, `monat`, `positionId`, `anteile`, `kurs` |
| `investitionen` | `id` = Monat + Position, `monat`, `positionId`, `betrag` |
| `einstellungen` | `schluessel`, `wert` (z. B. Depot-Link) |
| `meta` (nur lokal) | letzte Änderung, Gerätename, Schema-Stand |

Alle fachlichen Tabellen erhalten zusätzlich `createdAt`, `updatedAt` und `deletedAt` (Löschmarke).

## Konsequenzen

- Monate werden intern als `JJJJ-MM` gespeichert; die Anzeige (z. B. „Jun 26“) bleibt.
- Löschungen werden als Löschmarke festgehalten, damit sie später synchronisiert werden können.
- Die fachlichen Regeln aus `CLAUDE.md` gelten unverändert: „kein Wert“ ≠ 0, Bestand und Investition unabhängig, unvollständige Monate verfälschen das Gesamtvermögen nicht, Löschen entfernt zugehörige Werte, Deaktivieren behält sie.
- Neue Installationen starten leer bzw. mit neutralen Beispielnamen, ohne echte Banknamen.
