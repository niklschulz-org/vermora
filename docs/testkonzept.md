# Testkonzept

Stand 16.12.2026. Was geprüft wird, bevor ein neuer Stand von Vermora veröffentlicht wird, und wie sichergestellt wird, dass die angezeigten Zahlen stimmen.

## Ziel

Die Zahlen in der App müssen immer stimmen, denn es sind Finanzdaten. Das soll nicht von Aufmerksamkeit abhängen, sondern automatisch geprüft werden: Wer einen Fehler einbaut, bekommt ihn vor der Veröffentlichung gemeldet.

## Grundregeln

- Nur mit erfundenen Daten testen, nie mit dem echten Bestand.
- Von Hand vor der Veröffentlichung in der Testversion prüfen (`npm run dev`). Sie hat einen eigenen Speicher, getrennt von der echten App.
- Schlägt etwas fehl, wird nicht veröffentlicht.
- Ein Test wird nur geändert, wenn sich das gewünschte Verhalten mit Freigabe ändert.
- **Sollwerte kommen nicht aus der App.** Ein Test, der nur festhält, was die App heute ausgibt, findet keinen Fehler, der von Anfang an drin war. Wo es um Beträge und Prozente geht, wird das erwartete Ergebnis unabhängig von der App gerechnet (von Hand oder in einer Tabelle) und mit dem Rechenweg dokumentiert.
- Eine Rechenfunktion gilt erst als fertig, wenn sie einen fachlichen Test hat.

## Ablauf

| Schritt | Wann | Was | Wer |
|---|---|---|---|
| 1. Automatik | bei jedem Commit | Projektprüfung (auch: jede Rechenfunktion hat einen Test), Typprüfung, alle Tests mit Mindestabdeckung | läuft selbst |
| 1a. Gegenprobe | vor einer größeren Version und nach Änderungen an Rechenregeln | `npm run gegenprobe` | Claude oder du |
| 2. Handprüfung | vor der Übernahme nach `main` | Checkliste unten: immer die Grundprüfung, dazu die Bereiche, die geändert wurden | du oder Claude |
| 3. Veröffentlichung | bei Änderung an `main` | die Prüfungen aus Schritt 1 und der Bau der App | läuft selbst |
| 4. Nachkontrolle | nach der Veröffentlichung | Geräteprüfung unten | du |

## Fachliche Festlegungen

Diese Regeln sind entschieden und werden durch Tests festgehalten.

| Nr. | Regel |
|---|---|
| R1 | „Kein Wert“ ist etwas anderes als 0. In Summen zählt ein fehlender Wert wie 0, wird aber nie als echte 0 angezeigt. |
| R2 | **Rendite** = Kursgewinn geteilt durch Kapitaleinsatz, beide seit Beginn. Kapitaleinsatz = alle erfassten Investitionen, auch die vor dem ersten Bestandsmonat; ein Verkauf wird als negative Investition erfasst. Kursgewinn = heutiger Wert minus Kapitaleinsatz. Die Rendite stimmt nur, wenn alle Käufe und Verkäufe erfasst sind. Sie ist nicht auf ein Jahr umgerechnet und kennt keine Ausschüttungen oder Gebühren. |
| R3 | **Unvollständiger Monat** (entschieden am 15.12.2026, umgesetzt in Version 0.9.0, [ADR 0015](decisions/0015-unvollstaendiger-monat.md)): Bei jeder Position gehören Anteile und Kurs zusammen, sonst lässt sich der Bestand nicht speichern. Ein Monat mit unvollständigem Depot aus alten Daten zählt nicht in Diagramm, Vormonatsvergleich und Gesamtvermögen. Konten und das ganze Depot dürfen leer bleiben. | **Seit 29.12.2026:** Solche Monate zählen mit den vorhandenen Werten ([ADR 0023](decisions/0023-gesamtvermoegen-ab-einem-wert.md)); Investitionen lassen sich auch ohne Bestand speichern ([ADR 0024](decisions/0024-investition-ohne-bestand-speichern.md)).
| R3a | **Leere Position neben einem Depotstand** (entschieden am 15.12.2026, [ADR 0016](decisions/0016-leere-position-im-depot.md); gefunden durch die Zufallstests): Hat eine Position weder Anteile noch Kurs, während im Depot eine andere einen Stand hat, ist der Monat unvollständig wie bei R3. Ohne Depotstand bleiben reine Investitionen erlaubt. | **Seit 29.12.2026:** Solche Monate zählen mit den vorhandenen Werten ([ADR 0023](decisions/0023-gesamtvermoegen-ab-einem-wert.md)).
| R3b | **Rundung in der Monatstabelle** (entschieden am 16.12.2026): Depot, Konten und Gesamt werden je für sich auf den Cent gerundet, Gesamt ist exakt gerechnet. „Gesamt“ darf deshalb um 1 Cent von der Summe der angezeigten Werte abweichen, mehr nicht. |
| R4 | Eine Position ohne eigenen Eintrag im neuesten Monat gilt weiter als nicht mehr gehalten (Wert 0), unverändert. |
| R5 | Rechenregeln des Rebalancing-Rechners: [ADR 0011](decisions/0011-rechenregeln-rebalancing.md). Zahleneingabe: [ADR 0014](decisions/0014-zahleneingabe.md). |

## Funktionsverzeichnis: was fachlich getestet sein muss

| Funktion | Risiko | Heute | Ergänzung |
|---|---|---|---|
| Zahleneingabe (Bestand, Investition, Rechner) | sehr hoch | Tests je Schreibweise, Rundreise (T3) | – |
| Depotwert, Kontosumme, Gesamtvermögen | sehr hoch | Tests, Referenzdatensatz mit Handrechnung (T1), Zufallstests (T2) | – |
| Vormonatsvergleich, Prozente | hoch | Test, Referenzdatensatz (T1), Zufallstests (T2) | – |
| Investition, Kursgewinn, Rendite (R2) | hoch | 4 Tests, Referenzdatensatz (T1), Zufallstests (T2) | – |
| Depot-Kennzahlen, Anteile am Depot | hoch | 3 Tests, Referenzdatensatz (T1), Zufallstests (T2) | – |
| Übersicht, Monatsauswahl, Diagramm | mittel | rund 10 Tests, Tests zum unvollständigen Monat, Referenzdatensatz (T1) | – |
| Rebalancing-Rechner | hoch | 12 + 18 Tests, Zufallsfälle für die Summen (T5) | – |
| CSV-Kontoabgleich | hoch | 12 Tests (Datei lesen), „alter Stand + Umsätze“ getestet (T5) | – |
| Speichern, Löschen, Import, Export, Backup | sehr hoch | rund 40 Tests, Export und Import ändern keine Kennzahl (T4) | – |
| Anzeige und Formatierung | mittel | Tests, angezeigte Summen (T5, R3b) | – |

Der Rechen- und Datencode wird bereits zu fast 100 % von Tests durchlaufen. Das zeigt aber nur, dass er ausgeführt wird, nicht dass die Ergebnisse stimmen. Darum gelten die Grundregeln oben.

## Plan zum Ausbau

Jeder Schritt wird einzeln erklärt und erst nach deiner Freigabe umgesetzt.

| Nr. | Schritt | Wirkung | Stand |
|---|---|---|---|
| T1 | **Referenzdatensatz mit Handrechnung:** erfundener Datensatz über mehrere Monate mit allen Sonderfällen (Startbestand, Kauf vor dem ersten Bestand, Verkauf, Konto mit 0 oder negativ, fehlender Kurs). Sollwerte rechnet Claude unabhängig von der App; du kannst sie gegenprüfen. Der Test vergleicht jede Kennzahl auf den Cent | findet Rechenfehler von Anfang an | ✅ [Referenzdatensatz](referenzdatensatz.md), 9 Tests, Gegenprobe rot |
| T2 | **Zufallstests (Eigenschaften):** zum Beispiel Gesamt = Depot + Konten, Wert = Einsatz + Kursgewinn, Anteile ergeben 100 %, Reihenfolge der Monate ist egal. Für den Rechner bestanden 30.000 Zufallsfälle | findet Fehler in Fällen, an die niemand denkt | ✅ [Zufallstests](#zufallstests-t2): 18 Regeln, je 1000 Datensätze, feste Startzahl |
| T3 | **Rundreise der Eingabe:** jede Zahl, die man in einem Feld tippen kann, wird so gespeichert und angezeigt, wie sie gemeint ist | schützt vor falsch verstandenen Eingaben | ✅ `tests/eingabeRundreise.test.js` |
| T4 | **Export und Import:** Referenzdatensatz exportieren, importieren, alle Kennzahlen müssen identisch sein | schützt vor Datenverlust und Verfälschung | ✅ `tests/sicherungRundreise.test.js`, auch 100 Zufallsdatensätze |
| T5 | **Rechnungen aus Bildschirmteilen herausziehen:** CSV-Stand (alter Stand + Umsätze) und Summe im Rechner, dann testen | macht die letzten Rechnungen testbar | ✅ `tests/bildschirmRechnungen.test.js` |
| T6 | **R3 umsetzen:** unvollständiger Monat; mit Tests und eigener Entscheidungsnotiz | verhindert falsche Einbrüche | ✅ Version 0.9.0 |
| T7 | **Prüfskript erweitern:** schlägt fehl, wenn eine exportierte Funktion in `src/lib/` in keinem Test vorkommt; `npm test` prüft eine Mindestabdeckung für `src/lib/` und `src/daten/` (Zeilen 98 %, Verzweigungen 90 %, Funktionen 95 %) | neue Rechnungen können nicht ungetestet bleiben | ✅ `scripts/check-repo.js`, `npm test` |
| T8 | **Gegenprobe:** 12 Fehler absichtlich einbauen, jeder muss Tests rot machen; läuft auf einer Kopie, das Projekt bleibt unverändert | zeigt, ob die Tests wirklich schützen | ✅ `npm run gegenprobe`, 12 von 12 bemerkt |
| T9 | **Optional, Browser-Test:** die wichtigsten Wege mit erfundenen Daten automatisch durchklicken | prüft das Zusammenspiel von Maske und Anzeige | ⬜ |

Nicht automatisch lösbar bleibt, ob eine Rechenregel fachlich gemeint ist. Das entscheidest du; siehe Festlegungen.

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

## Zufallstests (T2)

`tests/zufallstests.test.js` prüft 18 Regeln, die für **jeden** Datensatz gelten müssen, an je 1000 zufällig erzeugten (erfundenen) Datensätzen mit 1 bis 3 Konten, 1 bis 3 Positionen und 1 bis 14 Monaten. Der Generator (`tests/zufallsGenerator.js`) hat eine **feste Startzahl** (20261215): jeder Lauf erzeugt dieselben Datensätze, jeder Fehler ist reproduzierbar. Er enthält Lücken, Nullen, überzogene Konten, Verkäufe, Monate nur mit Investition und unvollständige Depots.

- **Regeln:** nur Monate mit mindestens einem Wert zählen; Gesamt = Depot + Konten; Übersicht stimmt mit den Rohdaten überein; Kontolinien und Lücken; Monate ohne Wert ändern nichts; Reihenfolge der Monate; Kopfzahl; Zeiträume; Vormonatsvergleich; Depot (Gesamt, Vormonat, Anteile = 100 %, Kapitaleinsatz, Rendite); Investitionsverlauf; Konten und bisheriger Kontostand.
- **Gegenseite unabhängig:** Die Regeln sind im Test einfach und eigenständig geschrieben, nicht aus den Rechenfunktionen der App abgeleitet. Eine Regel, die nur „Gesamt = Depot + Konten“ prüft, würde einen Rechenfehler in beiden Teilen nicht bemerken. Deshalb vergleicht der Test auch mit den Rohdaten.
- **Kleinster Fall:** Schlägt eine Regel fehl, verkleinert der Test den Datensatz selbständig und zeigt den kleinsten, der sie verletzt.
- **Laufzeit:** etwa 0,35 Sekunden für alle 18 Regeln. Die Tests laufen nur auf dem Rechner und bei GitHub, nie auf dem Gerät mit der App.
- **Gegenprobe:** Drei absichtlich eingebaute Fehler (falsche Prozentrechnung, Kursgewinn ohne Zurücksetzen, negative Kontostände nicht gezählt) wurden alle gefunden.
- **Ergebnis:** Die Zufallstests fanden eine fachliche Lücke (leere Position neben einem Depotstand). Sie ist mit R3a entschieden und umgesetzt, die Regel „Wert = Einsatz + Kursgewinn“ gilt jetzt für jeden Datensatz.
