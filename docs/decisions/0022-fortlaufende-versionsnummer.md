# 0022 – Fortlaufende Versionsnummer

**Status:** Gültig

## Kontext

Bisher hatte die Version drei Stellen (zuletzt 0.18.0). Bei jeder Veröffentlichung war zu entscheiden, welche Stelle steigt. fitlog zählt einfach hoch.

## Entscheidung

- Eine ganze Zahl, die bei jeder Veröffentlichung um eins steigt, dahinter der Commit.
- Start bei 63: Bis dahin wurde Vermora 62-mal erfolgreich veröffentlicht.
- In `package.json` steht sie als erste Stelle (`63.0.0`), weil npm drei Stellen verlangt.

## Folgen

- Alte Einträge im Changelog behalten ihre dreistelligen Nummern.
- Den Umzug mit den echten Daten markiert keine besondere Nummer (früher 1.0.0) mehr; er wird im Changelog vermerkt.
