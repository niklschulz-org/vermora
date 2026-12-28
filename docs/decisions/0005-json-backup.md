# 0005 – Manuelles JSON-Backup und Import

**Status:** Gültig (umgesetzt; Ablage über den Teilen-Dialog auf dem iPhone folgt mit der Auslieferung)

## Kontext

Ohne Server gibt es keinen automatischen Abgleich zwischen den Geräten und keine Sicherung außerhalb des Browsers. Die alte App hat bereits einen vollständigen Export/Import (Konten, Positionen, alle Monate, Depot-Link).

## Entscheidung

- Format: `{ app, formatVersion, exportedAt, geraet, data }`. Neuere Formatversionen werden abgelehnt, ältere umgewandelt.
- Der Import erkennt zusätzlich das alte Exportformat (ohne Versionskennung) und wandelt es um.
- Speichern über den Teilen-Dialog (iPhone) bzw. Download (Mac), Dateiname mit Datum, Ablage z. B. in iCloud Drive. Unverschlüsselt.
- Vor jedem Import: Vorschau (Monate, Konten, Positionen, Zeitraum), Warnung, wenn das Gerät neuere Änderungen hat als die Datei, und Angebot, den aktuellen Stand vorher zu sichern. Der Import ersetzt alles in einer einzigen Transaktion.
- Eine Erinnerung nach dem Speichern gab es bis Dezember 2026; sie ist entfernt, weil die Anbindung an einen Server folgen soll. Bis dahin sichert nur „Exportieren“.

## Konsequenzen

- Die App merkt sich den Zeitpunkt der letzten Änderung, auch bei Löschungen und Einstellungen.
- Backup-Dateien sind vertraulich und gehören nie in ein Repo oder an Claude.
- Tests nutzen ausschließlich erfundene Backup-Dateien.
