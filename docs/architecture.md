# Architektur

## Heute (übernommener Stand)

Der Code ist die übernommene Fassung der bisherigen lokalen Mac-Anwendung:

- **Oberfläche:** React 19 mit Vite 8, Diagramme mit Recharts 3, Symbole mit lucide-react 1, eine CSS-Datei (`src/styles/global.css`).
- **Server:** Express mit SQLite (`better-sqlite3`) in `server/`, nur auf dem eigenen Rechner erreichbar. Die Oberfläche spricht ihn ausschließlich über `src/lib/api.js` an.
- **Rechenlogik:** frei von Oberfläche und Server in `src/lib/` und `shared/` (Berechnungen, Investitionen, Rebalancing, CSV-Umsätze, Formatierung, Monatsformat, dazu Monatsauswahl, Vormonatsvergleich und die Kennzahlen von Übersicht, Konten- und Depot-Tab). Die Bildschirmteile rechnen selbst nichts mehr Wesentliches. Abgesichert durch Tests in `tests/` und in TypeScript geschrieben; die gemeinsamen Datentypen stehen in `src/lib/typen.ts`. Oberfläche und `src/lib/api.js` sind noch JavaScript.
- **Datenformat:** ein Datensatz je Monat mit verschachtelten Werten; IDs aus Namen abgeleitet.

Server und SQLite werden in Phase 3 durch eine lokale Datenbank im Browser ersetzt.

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
