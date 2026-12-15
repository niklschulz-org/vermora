# Testkonzept

Entwurf, Stand 12.12.2026. Was geprüft wird, bevor ein neuer Stand von Vermora veröffentlicht wird.

## Grundregeln

- Nur mit erfundenen Daten testen, nie mit dem echten Bestand.
- Von Hand vor der Veröffentlichung in der Testversion prüfen (`npm run dev`). Sie hat einen eigenen Speicher, getrennt von der echten App.
- Schlägt etwas fehl, wird nicht veröffentlicht.
- Ein Test wird nur geändert, wenn sich das gewünschte Verhalten mit Freigabe ändert.

## Ablauf

| Schritt | Wann | Was | Wer |
|---|---|---|---|
| 1. Automatik | bei jedem Commit | Projektprüfung, Typprüfung, alle Tests | läuft selbst |
| 2. Handprüfung | vor der Übernahme nach `main` | Checkliste unten: immer die Grundprüfung, dazu die Bereiche, die geändert wurden | du oder Claude |
| 3. Veröffentlichung | bei Änderung an `main` | die Prüfungen aus Schritt 1 und der Bau der App | läuft selbst |
| 4. Nachkontrolle | nach der Veröffentlichung | Geräteprüfung unten | du |

## Grundprüfung (immer, Mac-Breite und schmale Breite)

| Nr. | Schritte | Erwartet |
|---|---|---|
| B01 | App öffnen, Übersicht, Konten, Depot und Einstellungen aufrufen | jede Seite erscheint vollständig, nichts überlappt |
| B02 | „Neuer Eintrag“: Bestand erfassen und speichern | Werte erscheinen auf den Seiten, Hinweis aufs Backup |
| B03 | „Neuer Eintrag“: Investition erfassen und speichern | „Investiert“ im Depot steigt, der Bestand bleibt gleich |
| B04 | Exportieren, etwas ändern, die Datei wieder importieren | Vorschau mit Warnung, danach der Stand aus der Datei |

## Je nach Änderung

| Nr. | Bereich | Schritte | Erwartet |
|---|---|---|---|
| E01 | Einstellungen | Konto anlegen, umbenennen, deaktivieren, löschen | deaktivieren behält die Werte, löschen fragt nach |
| E02 | Kontoabgleich | erfundene CSV-Datei einlesen | Umsätze und Stand passen zur Datei |
| A01 | Rechner | Kurs ändern, schließen, neu öffnen | wieder der gespeicherte Kurs, Depot unverändert |
| A02 | Rechner | „Als Investition übernehmen“ | die Maske zeigt die berechneten Käufe |
| A03 | Rechner | übernehmen in einen Monat mit Investition | Beträge werden addiert, Hinweis „addiert“ |
| A05 | Rechner | übernehmen, dann „Abbrechen“ | nichts gespeichert |
| A06 | Rechner | ohne Betrag | „Als Investition übernehmen“ ist gesperrt |
| A07 | Rechner | neben das Fenster klicken | Fenster bleibt offen |

## Geräteprüfung nach der Veröffentlichung (Mac und iPhone)

| Nr. | Schritte | Erwartet |
|---|---|---|
| D01 | installierte App öffnen | Hinweis auf die neue Version, nach „Neu laden“ sind die Daten noch da |
| D02 | ohne Internet öffnen | App startet |
| D03 | die geänderte Stelle kurz ansehen und bedienen | passt auf den Bildschirm, Tastatur verdeckt nichts Nötiges |

## Rechenfälle des Rebalancing-Rechners (automatisch)

Sie laufen bei Schritt 1 und 3 mit (`tests/rebalancingFachlich.test.js`). Die Rechenregeln stehen in [ADR 0011](decisions/0011-rechenregeln-rebalancing.md).

Testdepot, wenn nichts anderes dasteht: Welt 6 Anteile zu 100 € (Ziel 70 %), Schwellen 8 Anteile zu 50 € (Ziel 30 %).

| Nr. | Situation | Erwartet |
|---|---|---|
| F01 | 500 € | Welt 4, Schwellen 2, Rest 0 €; danach 66,7 % / 33,3 % |
| F02 | 500 €, Brokerkurs Welt 110 € | Welt 4, Schwellen 1, Rest 10 €; danach 71,0 % / 29,0 % |
| F03 | Welt 2, Schwellen 16 Anteile; 300 € | nur Welt 3 |
| F04 | 120 € | Welt 1, Rest 20 € |
| F05 | Depot genau im Ziel (Welt 7, Schwellen 6), 1.000 € | Welt 7, Schwellen 6; weiter 70 % / 30 % |
| F06 | zusätzlich Gold 500 € ohne Zielanteil, 500 € | Gold zählt nicht mit: vorher 60 % / 40 %, danach 66,7 % / 33,3 % |
| F07 | 150 € | Welt 1, Schwellen 1, auch wenn Schwellen schon über dem Ziel liegt |
| F08 | wie F02 | „vorher“ mit eingetragenen Kursen: 62,3 % / 37,7 % |
| G01 | Betrag leer oder 0 | kein Kauf, keine Meldung |
| G02 | 30 € | Hinweis, dass der Betrag nicht reicht; Rest 30 € |
| G03 | 50 € | Schwellen 1 |
| G04 | 100 € | Welt 1 |
| G05 | eine Position, Kurs 33,33 €, 99,99 € | 3 Anteile, Rest 0 € |
| G06 | 1.000.000 € | Welt 7001, Schwellen 5998; danach 70 % / 30 % |
| G07 | Zielanteile zusammen 90 % | rechnet ohne Hinweis |
| G08 | neue Position ohne Kurs | Hinweis auf den fehlenden Kurs, kein Kauf |
| G09 | keine Position mit Zielanteil | Hinweis, Zielanteile festzulegen |
| N01 | Betrag „-500“, „abc“, „500 €“, „12,345“ | lässt sich nicht eingeben |
| N02 | Betrag „1.500“ und „12.50“ | 1500 € und 12,50 € |
| N03 | Kurs Welt „101,50“ | Welt 4, Schwellen 1, Rest 44 € |
| N04 | Kurs „101.50“ | gilt als 101,50 € (eine Regel für alle Felder, [ADR 0014](decisions/0014-zahleneingabe.md)) |
| N05 | Kurs „1.250,00“ | 1250 € |
| N06 | Kurs leer, „0“, „-110“, „110 €“ | gilt als fehlend |
| N07 | Tippfehler: Kurs 1000 statt 100 | rechnet ohne Warnung |
