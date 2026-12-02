# Changelog

Format angelehnt an [Keep a Changelog](https://keepachangelog.com/). Ein Eintrag pro nennenswerter Änderung, neueste zuerst.

## 2026-12-02 (TypeScript eingerichtet)

### Added
- TypeScript 7 im strengen Modus (`tsconfig.json`), Typbeschreibungen für React 18, Befehl `npm run typecheck`, der auch vor jedem Commit läuft. Bestehende `.js`/`.jsx`-Dateien werden vorerst nicht geprüft ([ADR 0003](decisions/0003-typescript-streng.md)).

## 2026-12-02 (Projektgerüst)

### Added
- Neues Repository ohne die Historie der alten App.
- Programmcode der bisherigen Produktions-App übernommen (ohne Daten, Mac-Dock-App und Hilfsskripte).
- `CLAUDE.md` mit der Datenregel, `README.md`, `docs/architecture.md` und die Entscheidungsnotizen 0001–0006.
- Schutz vor Datenlecks: `.gitignore`, Prüfskript `npm run check` und automatische Prüfung vor jedem Commit.

### Changed
- Paketname `vermora`; Befehl `import:csv` entfernt (Werkzeug nicht übernommen).
