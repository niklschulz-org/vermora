# 0001 – GitHub Pages in eigener Organisation, Repo öffentlich

**Status:** Gültig (umgesetzt: https://niklschulz-org.github.io/vermora/)

## Kontext

Die App braucht HTTPS-Hosting (Voraussetzung für Service Worker und Installation). Der Browser trennt gespeicherte Daten nach Adresse (Schema, Name, Port). Alle Seiten unter `<konto>.github.io/…` teilen sich im selben Browser denselben Speicher – eine andere App unter dieser Adresse könnte die Vermögensdaten lesen oder löschen.

## Entscheidung

Auslieferung über GitHub Pages aus einer **eigenen kostenlosen GitHub-Organisation**. Damit bekommt die App eine eigene Adresse und einen eigenen Speicherbereich. Das Repo ist öffentlich (GitHub Pages ist im kostenlosen Tarif nur für öffentliche Repos verfügbar).

## Konsequenzen

- In dieser Organisation wird **nur diese App** über GitHub Pages veröffentlicht; jede weitere Seite dort würde sich den Speicher mit ihr teilen.
- Der Code ist öffentlich. Echte Daten, lokale Pfade und Infrastruktur-Details dürfen nie ins Repo (s. `CLAUDE.md`).
- Ein späterer Adresswechsel (anderer Repo-Name, eigener Server) bedeutet einen leeren Speicher unter der neuen Adresse – Umzug per Export/Import.
- Wer auf `main` pushen kann, kann Code ausliefern, der die Daten liest: Zwei-Faktor-Anmeldung ist Pflicht.
