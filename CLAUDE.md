# Vermora – Hinweise für Claude Code

Vermögensdashboard als Web-App für Mac und iPhone, im Umbau aus einer lokalen Mac-Anwendung. Bevor du Änderungen machst: [`docs/architecture.md`](docs/architecture.md) und die Entscheidungen in [`docs/decisions/`](docs/decisions/) lesen – sie enthalten den aktuellen Stand, nicht raten oder aus dem Code allein rekonstruieren.

## Wichtigste Regel: echte Vermögensdaten

**Echte Vermögensdaten werden niemals nach GitHub hochgeladen und niemals von Claude oder Claude Code gelesen** – auch nicht zum Zählen, Vergleichen oder „nur kurz Reinschauen“.

- Tabu sind: alle `server/data/`-Ordner (in diesem Repo und in den alten Dashboard-Ordnern neben diesem Projekt), Datenbankdateien (`*.db`, `*.db-wal`, `*.db-shm`, `*.sqlite`), Export-, Backup- und Importdateien sowie die Git-Historie der alten Dashboard-Ordner.
- Keine Befehle, die solche Inhalte nebenbei mitlesen: keine rekursive Suche, kein `diff -r`, kein `git log -p` über Ordner, die Daten enthalten können. Dateien immer einzeln benennen oder Datenordner ausdrücklich ausschließen.
- Die Produktions-App mit echten Daten nicht starten, ansehen oder per Screenshot prüfen.
- Entwickeln und Testen nur mit **erfundenen** Daten. Testdaten sind erkennbar ausgedacht (z. B. „Girokonto Test“, runde Beträge).
- Datenumzug, Probeimport und Datenvergleich führt allein die Nutzerperson aus, in ihrem eigenen Safari, nie im Browser von Claude.
- Fehlerberichte mit echten Werten nicht anfordern; Probleme mit erfundenen Daten nachstellen.

Im Zweifel: fragen statt lesen.

## Öffentliches Repo

Das Repo wird öffentlich auf GitHub liegen. Niemals hinein: echte Daten, lokale Pfade mit Benutzernamen, private E-Mail-Adressen, Infrastruktur-Details (Tailscale-Namen, IP-Adressen, Ports, Zugänge), Zugangsschlüssel. Nur Prinzipien und Platzhalter.

## Arbeitsweise

- Jeder Teilschritt wird vorher erklärt und erst nach Freigabe umgesetzt; danach prüft die Nutzerperson. Nichts eigenständig umsetzen.
- Einfache Erklärungen ohne Fachsprache, Fachbegriffe beim ersten Auftreten erklären. Entscheidungsfragen gern zum Anklicken.
- Arbeit in Feature-Branches. Nach `main` (= Veröffentlichung) nur auf ausdrückliche Anweisung.
- Commits mit der GitHub-`noreply`-Adresse (in diesem Repo lokal eingestellt).
- **Vor jedem Commit läuft `npm run check`** (`scripts/check-repo.js`) automatisch über `scripts/hooks/pre-commit`. Es blockiert Datenbanken, Datenordner, Backup-/Export-/Importdateien (nur am Namen erkannt, nie geöffnet), lokale Pfade, fremde E-Mail-Adressen, IBAN-ähnliche Nummern, Tailscale-Adressen, tote Verweise und fehlende Statuszeilen. Nie mit `--no-verify` umgehen. Nach einem neuen Klonen einmal `git config core.hooksPath scripts/hooks` ausführen.
- **Tests** (`npm test`, Node-Testläufer, laufen ebenfalls vor jedem Commit) liegen in `tests/` und halten das heutige Rechenverhalten fest. Testdaten nur erfunden (`tests/testdaten.js`). Ein Test wird nur geändert, wenn sich das gewünschte Verhalten mit Freigabe der Nutzerperson ändert – nie, nur damit er wieder besteht.
- **TypeScript im strengen Modus** ([ADR 0003](docs/decisions/0003-typescript-streng.md)): `npm run typecheck` läuft ebenfalls vor jedem Commit. Neue Dateien als `.ts`/`.tsx` schreiben. Der gesamte Code in `src/` ist umgestellt (Bildschirmteile als `.tsx`), Datentypen in `src/lib/typen.ts`. JavaScript gibt es nur noch in `tests/`, `scripts/` und `vite.config.js`. „Kein Wert“ als `null` typisieren, nie als `0`. Typfehler nicht mit `any`, `@ts-ignore` oder `as` wegdrücken, sondern beheben.

## Doku bei jeder Änderung mitpflegen

- Architektur- oder Funktionsänderung → passende Datei in `docs/` im selben Zug aktualisieren.
- Nennenswerte Entscheidung → neue Notiz in `docs/decisions/`, fortlaufend nummeriert. Direkt unter der Überschrift: `**Status:** Gültig | Überholt durch ADR NNNN | Teilweise überholt durch ADR NNNN` (Zusatz in Klammern erlaubt). Löst eine neue Notiz eine ältere ab, deren Statuszeile im selben Zug anpassen.
- Jede Änderung → kurzer Eintrag in [`docs/CHANGELOG.md`](docs/CHANGELOG.md).

## Versionsnummer

Eine fortlaufende Zahl wie in fitlog ([ADR 0022](docs/decisions/0022-fortlaufende-versionsnummer.md)). Bei jedem Veröffentlichen (Änderung an `main`) um eins erhöhen: `npm version major --no-git-tag-version` (ändert `package.json` und `package-lock.json`). Die App zeigt „Version 63 · <Commit>“. Reine Änderungen an Doku oder Tests erhöhen nichts.

## Fachliche Regeln, die erhalten bleiben müssen

- „Kein Wert“ ist etwas anderes als „0“.
- Bestand und Investition sind unabhängig: Löschen im Konten-Tab lässt das Depot unberührt und umgekehrt.
- Sobald in einem Monat ein Wert eingetragen ist, zählt er mit den vorhandenen Werten für Gesamtvermögen, Konten- und Depotstand; eine Depotposition nur mit Anteilen und Kurs ([ADR 0023](docs/decisions/0023-gesamtvermoegen-ab-einem-wert.md)).
- Konto oder Position löschen entfernt zugehörige Werte; „deaktivieren“ behält die Historie.

## Stand

Phase 2 (Sicherheitsnetz) abgeschlossen. Die Rechenlogik ist ausgelagert, durch Tests abgesichert und in TypeScript. Phase 3 läuft: Die App speichert im Browser (`src/daten/`), der frühere Server (Express + SQLite) ist entfernt, die Bildschirmteile sind TypeScript und der frühere Ordner `shared/` liegt in `src/lib/`. Damit ist der Umbau von Phase 3 abgeschlossen. Phase 4 (Backup und Migration) läuft: Backup-Format mit Vorschau und Warnung vor dem Überschreiben neuerer Änderungen stehen (`src/daten/backup.ts`). Der Umzug ist geprüft: Die Nutzerperson hat ihre echten Daten selbst importiert und verglichen, Ergebnis „stimmt“; das dafür gebaute Vergleichsskript ist wieder entfernt. Damit ist Phase 4 abgeschlossen. Phase 5 (GitHub und Auslieferung) läuft: Das Repo liegt öffentlich auf GitHub; die App wird bei jeder Änderung an `main` geprüft und unter `https://niklschulz-org.github.io/vermora/` veröffentlicht (`.github/workflows/`), mit Schutzregel ([ADR 0007](docs/decisions/0007-schutzregel-csp.md)). Noch keine echten Daten unter dieser Adresse (Umzug erst in Phase 8). Phase 5 ist abgeschlossen. Phase 6 (installierbare Web-App) ist abgeschlossen: Manifest, Offline-Betrieb mit Update-Hinweis und dauerhafter Speicher ([ADR 0008](docs/decisions/0008-installierbar-offline.md)); auf iPhone und Mac installiert, offline und mit Update getestet (nur Testdaten). Phase 7 (neues Layout, zuerst Mac mit Sidebar und voller Breite, dann iPhone) läuft: Das Fundament steht – Design-Tokens, eine Breiten-Grenze, Eingabefelder 16 px ([ADR 0009](docs/decisions/0009-layout-grundsaetze.md)) – und das Gerüst mit Sidebar und voller Breite (`src/components/Sidebar.tsx`, Seiten in `src/lib/seiten.ts`). Neue Gestaltungswerte nur über die Tokens in `src/styles/tokens.css`. Vor jeder Gestaltungsänderung [`docs/design-system.md`](docs/design-system.md) lesen und danach mitpflegen; sichtbare Änderungen vorher einzeln abstimmen.
