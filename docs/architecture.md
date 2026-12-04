# Architektur

## Heute (übernommener Stand)

Der Code ist die übernommene Fassung der bisherigen lokalen Mac-Anwendung:

- **Oberfläche:** React 19 mit Vite 8, Diagramme mit Recharts 3, Symbole mit lucide-react 1, eine CSS-Datei (`src/styles/global.css`).
- **Server:** Express mit SQLite (`better-sqlite3`) in `server/`, nur auf dem eigenen Rechner erreichbar. Die Oberfläche spricht ihn ausschließlich über `src/lib/api.js` an.
- **Rechenlogik:** frei von Oberfläche und Server in `src/lib/` und `shared/` (Berechnungen, Investitionen, Rebalancing, CSV-Umsätze, Formatierung, Monatsformat, dazu Monatsauswahl, Vormonatsvergleich und die Kennzahlen von Übersicht, Konten- und Depot-Tab). Die Bildschirmteile rechnen selbst nichts mehr Wesentliches. Abgesichert durch Tests in `tests/` und in TypeScript geschrieben; die gemeinsamen Datentypen stehen in `src/lib/typen.ts`. Oberfläche und `src/lib/api.js` sind noch JavaScript.
- **Datenformat:** ein Datensatz je Monat mit verschachtelten Werten; IDs aus Namen abgeleitet.

Server und SQLite werden in Phase 3 durch eine lokale Datenbank im Browser ersetzt.

## Datenschicht im Browser (Phase 3, gebaut, noch nicht angeschlossen)

- `src/daten/datenbank.ts`: Aufbau der IndexedDB-Datenbank mit Dexie nach [ADR 0006](decisions/0006-datenmodell.md) – Tabellen `konten`, `positionen`, `kontostaende`, `depotstaende`, `investitionen`, `einstellungen`, `meta`. Monate als `JJJJ-MM`, Wert-Zeilen mit der ID „Monat|Konto“ bzw. „Monat|Position“.
- `src/daten/datenschicht.ts`: dieselben Befehle wie `src/lib/api.js` (`getState`, `createKonto`, `updateEntry`, …) mit den Regeln aus `server/routes.js`; dazu `richteEin` (Beispieldaten beim allerersten Start), `importState` (Sicherung im bisherigen Format) und `letzteAenderung`. Nach außen bleibt das bisherige Format (ein Eintrag je Monat, „Jun 26“).
- Löschen setzt eine Löschmarke (`deletedAt`), statt Zeilen zu entfernen; ein Import ersetzt dagegen alles vollständig.
- Tests: `tests/datenschicht.test.js` mit `fake-indexeddb` (nachgebauter Browser-Speicher) und erfundenen Daten.

Bewusste Abweichungen vom alten Server:
- Neue Konten und Positionen bekommen eine zufällige ID statt einer aus dem Namen abgeleiteten; importierte IDs bleiben.
- Ein Monat ohne einen einzigen Wert existiert nicht mehr als leere Hülle.
- Eine Position ohne Anteile, Kurs und Investition wird nicht gespeichert (die Masken entfernen solche Angaben ohnehin).
- Die Werte eines Monats stehen in der Reihenfolge der Konten bzw. Positionen in der Verwaltung, nicht in der Reihenfolge des Speicherns.
- Beispieldaten nur beim allerersten Start und ohne Banknamen; der alte Server legte sie bei jedem Start ohne Konten neu an.
- Ein Monat, der in einer Sicherung doppelt vorkommt, oder ein unlesbarer Monat bricht den Import ab; die bisherigen Daten bleiben dann unverändert.

## Ziel

```
Quellcode (GitHub, ohne Daten)
   │ Push auf main
   ▼
GitHub Actions:  prüfen → testen → bauen
   ▼
GitHub Pages (eigene Adresse, HTTPS)
   │ einmal laden, danach offline
   ▼
┌─ iPhone (Home-Bildschirm) ─┐     ┌─ Mac (Dock-Web-App) ─┐
│ React-Oberfläche           │     │ React-Oberfläche     │
│ Datenschicht → IndexedDB   │     │ Datenschicht → IDB   │
└──────────┬─────────────────┘     └──────────┬───────────┘
           └──── manuelles JSON-Backup ───────┘
Später: eigener Server liefert die App aus und synchronisiert
```

| Baustein | Entscheidung |
|---|---|
| Auslieferung | GitHub Pages in eigener Organisation ([ADR 0001](decisions/0001-github-pages-eigene-organisation.md)) |
| Oberfläche | React behalten ([ADR 0002](decisions/0002-react-behalten.md)) |
| Sprache | TypeScript im strengen Modus ([ADR 0003](decisions/0003-typescript-streng.md)) |
| Datenhaltung | IndexedDB mit Dexie ([ADR 0004](decisions/0004-indexeddb-mit-dexie.md)) |
| Sicherung | JSON-Backup per Datei ([ADR 0005](decisions/0005-json-backup.md)) |
| Datenmodell | Eine Zeile je Wert, UUIDs, Zeitstempel ([ADR 0006](decisions/0006-datenmodell.md)) |
| Offline und Installation | Web-App-Manifest und Service Worker (Phase 6) |

## Später: eigener Server

Gemeinsame Hardware mit einer anderen App, Zugriff nur über Tailscale, echte Synchronisation zwischen Mac und iPhone. Die Trennung beider Apps (eigene Ports, Benutzerkonten oder Container, Zugriffsregeln) wird vor dem Einrichten eigens geplant. Konkrete Infrastruktur-Details gehören nicht in dieses Repo.
