# 0004 – Lokale Datenhaltung mit IndexedDB und Dexie

**Status:** Gültig (umgesetzt; die App speichert seit Phase 3 Teil 2 im Browser, der Server ist seit Teil 3 entfernt)

## Kontext

Die bisherige App speichert in SQLite über einen lokalen Server, der nur auf dem Mac läuft. Die neue App soll ohne Server auf iPhone und Mac funktionieren, auch offline.

## Entscheidung

Daten liegen in IndexedDB im Browser, angesprochen über die Bibliothek Dexie. Eine gekapselte Datenschicht ersetzt `src/lib/api.js`; die Oberfläche greift nie direkt auf die Datenbank zu.

## Konsequenzen

- Jedes Gerät hat seinen eigenen Datenbestand; abgeglichen wird bis zum Server nur per Backup-Datei ([ADR 0005](0005-json-backup.md)).
- Installierte Apps (Home-Bildschirm, Dock) haben einen von Safari-Tabs getrennten Speicher: echte Daten erst nach der Installation importieren.
- Safari kann Daten von nicht installierten Seiten nach 7 Tagen ohne Besuch löschen; die App fragt dauerhaften Speicher an. Das ersetzt kein Backup.
- Express, SQLite und der Server-Ordner entfallen nach der Umstellung.
- Tests der Datenschicht laufen mit `fake-indexeddb` und erfundenen Daten.
- Entwicklungs- und Produktionsstand nutzen verschiedene Datenbanknamen.
