# 0010 – Ein gemeinsames Arbeitsfenster für Erfassen und Rechnen

**Status:** Gültig

## Kontext

„Neuer Bestand“, „Neue Investition“ und der Rebalancing-Rechner waren drei unterschiedlich aufgebaute Dialoge. Verworfen wurden ein Seitenpanel und eine eigene Seite.

## Entscheidung

- Alle drei nutzen ein gleich großes Fenster über der aktuellen Seite (`src/components/Arbeitsfenster.tsx`, aufbauend auf `Dialog`): Eingabe, Knöpfe unten, Monatswahl als `‹ Dez 2026 ›` in der Kopfzeile. Unter 768 px füllt es den Bildschirm.
- Nur der Rechner hat rechts eine Ergebnis-Spalte. Bestand und Investition sind einspaltig über die volle Breite; eine Ergebnis-Spalte dort wurde ausprobiert und wieder verworfen. Warnungen und Fehler stehen über den Knöpfen.
- Keines der drei schließt bei einem Klick daneben (auch der Rechner nicht mehr), damit Eingaben nicht verloren gehen.
- Der Rechner kann die berechneten Käufe als Investition übernehmen: Sie werden in der Investitionsmaske zum schon Erfassten addiert und erst mit „Speichern“ geschrieben.
