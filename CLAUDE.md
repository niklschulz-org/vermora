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
- **TypeScript im strengen Modus** ([ADR 0003](docs/decisions/0003-typescript-streng.md)): `npm run typecheck` läuft ebenfalls vor jedem Commit. Neue Dateien als `.ts`/`.tsx` schreiben. Die Rechenlogik (`src/lib/`, `shared/`) ist umgestellt, Datentypen in `src/lib/typen.ts`. Die übrigen `.js`/`.jsx` (Oberfläche, `api.js`, alter Server) werden noch nicht geprüft und erst umgestellt, wenn Tests sie absichern. „Kein Wert“ als `null` typisieren, nie als `0`. Typfehler nicht mit `any`, `@ts-ignore` oder `as` wegdrücken, sondern beheben.

## Doku bei jeder Änderung mitpflegen

- Architektur- oder Funktionsänderung → passende Datei in `docs/` im selben Zug aktualisieren.
- Nennenswerte Entscheidung → neue Notiz in `docs/decisions/`, fortlaufend nummeriert. Direkt unter der Überschrift: `**Status:** Gültig | Überholt durch ADR NNNN | Teilweise überholt durch ADR NNNN` (Zusatz in Klammern erlaubt). Löst eine neue Notiz eine ältere ab, deren Statuszeile im selben Zug anpassen.
- Jede Änderung → kurzer Eintrag in [`docs/CHANGELOG.md`](docs/CHANGELOG.md).

## Fachliche Regeln, die erhalten bleiben müssen

- „Kein Wert“ ist etwas anderes als „0“.
- Bestand und Investition sind unabhängig: Löschen im Konten-Tab lässt das Depot unberührt und umgekehrt.
- Monate ohne vollständigen Bestand verfälschen das Gesamtvermögen nicht.
- Konto oder Position löschen entfernt zugehörige Werte; „deaktivieren“ behält die Historie.

## Stand

Phase 2 (Sicherheitsnetz) abgeschlossen. Der Code ist noch die übernommene App (React + Express + SQLite), die Rechenlogik aber ausgelagert, durch Tests abgesichert und in TypeScript. Phase 3 läuft: Die App speichert im Browser (`src/daten/`). Der alte Server liegt noch in `server/`, wird aber nicht mehr benutzt. Nächster Schritt: Phase 3 Teil 3 (Server entfernen).
