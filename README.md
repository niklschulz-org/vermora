# Vermora

Persönliches Vermögensdashboard als Web-App für Mac und iPhone: Kontostände, Depot und Investitionen Monat für Monat erfassen und auswerten.

## Grundsätze

- **Daten bleiben auf deinen Geräten.** Die App speichert alles lokal im Browser (IndexedDB). Es gibt keinen Server, kein Konto und kein Tracking.
- **Sicherung per Datei.** Backups werden manuell als JSON-Datei exportiert und wieder importiert.
- **Funktioniert offline** nach dem ersten Laden und lässt sich auf dem Home-Bildschirm bzw. im Dock installieren.
- Dieses Repository enthält **nur Code** und erfundene Testdaten, niemals echte Vermögensdaten.

## Stand

Im Umbau. Die App läuft ganz im Browser (React, Daten in IndexedDB), ist unter https://niklschulz-org.github.io/vermora/ veröffentlicht, lässt sich installieren und startet offline. Echte Daten zieht erst später um; die mobile Bedienung folgt. Ziel und Entscheidungen: [`docs/architecture.md`](docs/architecture.md) und [`docs/decisions/`](docs/decisions/). Prüfungen vor einer Veröffentlichung: [`docs/testkonzept.md`](docs/testkonzept.md).

## Lizenz

Für den Code von Vermora gibt es bewusst keine offene Lizenz: Er darf angesehen, aber nicht weiterverwendet werden.

Die mitgelieferte Schrift **IBM Plex Sans** (`public/fonts/`) steht unter der SIL Open Font License 1.1, Copyright © 2017 IBM Corp.; der Lizenztext liegt in [`public/fonts/OFL.txt`](public/fonts/OFL.txt).
