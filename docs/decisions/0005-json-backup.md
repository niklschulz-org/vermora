# 0005 – Manuelles JSON-Backup und Import

**Status:** Gültig (teilweise umgesetzt: Format, Import des alten Formats, Vorschau und Transaktion; Warnung, Sicherungsangebot und Erinnerung folgen)

## Kontext

Ohne Server gibt es keinen automatischen Abgleich zwischen den Geräten und keine Sicherung außerhalb des Browsers. Die alte App hat bereits einen vollständigen Export/Import (Konten, Positionen, alle Monate, Depot-Link).

## Entscheidung

- Format: `{ app, formatVersion, exportedAt, geraet, data }`. Neuere Formatversionen werden abgelehnt, ältere umgewandelt.
- Der Import erkennt zusätzlich das alte Exportformat (ohne Versionskennung) und wandelt es um.
- Speichern über den Teilen-Dialog (iPhone) bzw. Download (Mac), Dateiname mit Datum, Ablage z. B. in iCloud Drive. Unverschlüsselt.
- Vor jedem Import: Vorschau (Monate, Konten, Positionen, Zeitraum), Warnung, wenn das Gerät neuere Änderungen hat als die Datei, und Angebot, den aktuellen Stand vorher zu sichern. Der Import ersetzt alles in einer einzigen Transaktion.
- Nach dem Speichern von Werten erinnert die App an ein Backup.

## Konsequenzen

- Die App merkt sich den Zeitpunkt der letzten Änderung, auch bei Löschungen und Einstellungen.
- Backup-Dateien sind vertraulich und gehören nie in ein Repo oder an Claude.
- Tests nutzen ausschließlich erfundene Backup-Dateien.
