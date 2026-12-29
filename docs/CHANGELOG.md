# Changelog

Format angelehnt an [Keep a Changelog](https://keepachangelog.com/). Ein Eintrag pro nennenswerter Änderung, neueste zuerst.

## 2026-12-29 (Version 70: Tastaturbedienung)

### Fixed
- Rebalancing-Rechner am Mac: Nach dem Schließen springt die Tastaturauswahl zurück zum Knopf, der ihn geöffnet hat.
- Monatsübersicht am Mac: Bei „Löschen?“ ist „Abbrechen“ vorausgewählt, zweimal Enter löscht nicht mehr. Danach liegt die Auswahl wieder auf dem Papierkorb.
- Aufklappende Auswahlen: Pfeiltasten wandern durch die Einträge, statt die Liste zu schließen.

## 2026-12-29 (Version 68: Kleinigkeiten)

### Changed
- Rebalancing-Rechner ohne Zielanteil: nur noch der Hinweis, ohne leere Ergebnisfläche darunter.
- Neue Investition: „Keine aktiven Positionen vorhanden.“

## 2026-12-29 (Version 67: Meldungen und Gesamtvermögen)

### Changed
- Sobald in einem Monat ein Wert eingetragen ist, werden Gesamtvermögen, Konten- und Depotstand aus den vorhandenen Werten berechnet. Depotpositionen zählen mit Anteilen und Kurs ([ADR 0023](decisions/0023-gesamtvermoegen-ab-einem-wert.md)).
- Leere Ansichten kürzer: „Noch keine Einträge vorhanden.“ und „Noch keine Konto-Werte / Depot-Werte vorhanden.“
- Einstellungen am Mac: Der Hinweis bei leerer Konten- bzw. Positionsliste ist entfallen.
- Neuer Bestand / Neue Investition: Bei „Bitte nur gültige Zahlen eingeben.“ bekommen die fehlerhaften Felder einen roten Rahmen.
- Hinweis vor dem Überschreiben: Monat und Jahr ausgeschrieben („Dezember 2026“).
- Neuer Bestand: „Bitte Anteile und Kurs vollständig eintragen“ nennt nur noch die Positionen (ohne Klammer); das fehlende Feld bekommt einen roten Rahmen.
- Neuer Bestand / Neue Investition: „Keine aktiven Konten oder Positionen vorhanden.“ (ohne Verweis auf die Einstellungen).
- Neue Investition aus dem Rechner: „Die Käufe aus dem Rebalancing-Rechner wurden zu bereits erfassten Investitionen addiert.“
- Investitionen lassen sich immer speichern, auch wenn der Position im Monat noch Anteile und Kurs fehlen ([ADR 0024](decisions/0024-investition-ohne-bestand-speichern.md)).
- CSV-Import: Meldungen ohne Warnzeichen; „Für dieses Konto ist noch kein CSV-Format eingerichtet.“ ohne Verweis auf die Einstellungen.
- CSV-Import ohne Umsätze: Monat und Jahr ausgeschrieben, das leere Kontofeld bekommt einen roten Rahmen.
- CSV-Import ohne Vormonatsstand: „Für den Vormonat ist kein Kontostand verfügbar. Der neue Bestand kann nicht berechnet werden.“
- CSV-Import: Passt die Datei nicht zum Format (Spalten, Datum oder Betrag), heißt die Meldung „Unerwartetes CSV-Format.“
- CSV-Format einrichten: Fehlermeldungen rot hinterlegt wie beim Import.
- CSV-Format einrichten: „Prüfe die ausgelesenen Zeilen vor dem Speichern.“ ohne Warnzeichen.
- Rebalancing-Rechner: „Trage für jede Position einen Kurs ein.“ wird nicht mehr angezeigt; „Kurs fehlt“ steht weiter bei der Position.
- Rebalancing-Rechner ohne Zielanteil: „Lege für mindestens eine Depot-Position einen Zielanteil fest.“
- Konto/Position löschen: ohne „Deaktivieren behält die Historie.“ und ohne „Abbrechen“ (✕ bleibt).
- Konto-, Depot- und Positionskarten zeigen ohne eingetragenen Wert einen Strich statt 0,00 €; „ggü. Vormonat“ entfällt, wenn es nichts zu vergleichen gibt. Eine Position ohne Wert zeigt im Depot nur Symbol und Name.
- Import-Warnung ohne Warnzeichen; bei neueren Daten auf dem Gerät: „Auf diesem Gerät sind aktuellere Bestände gespeichert als im ausgewählten Backup. Sie gehen beim Import verloren.“
- Import: „Der Import ersetzt alle aktuellen Daten auf diesem Gerät.“ steht gelb hinterlegt statt in roter Schrift.
- Update-Hinweis: nur noch „Eine neue Version von Vermora ist da.“
- Ladefehler: Kopf und Leiste bleiben; statt des Inhalts stehen Meldung und „Neu laden“.
- Import: „Ungültiges Backup-Format.“ heißt jetzt „Die Sicherung ist beschädigt oder unvollständig.“
- Import: doppelter Monat heißt jetzt z. B. „Oktober 2026 kommt in der Sicherung doppelt vor.“
- Neuer Bestand / Neue Investition: Eine Fehlermeldung verschwindet beim Wechsel des Monats.
- Bestand bearbeiten: Ein leerer Kontostand zeigt ein leeres Feld statt „null“.
- Ganze Kontostände, Kurse und Investitionen erscheinen mit „,00“ (beim Verlassen des Felds und beim Öffnen).
- Übersicht: Die Meldung heißt jetzt „Noch keine Werte vorhanden.“; der gelbe Hinweis zum neuesten Monat ist entfallen.

## 2026-12-29 (Version 66: Markieren)

### Changed
- Außerhalb von Eingabefeldern lässt sich in der App nichts mehr markieren (iPhone und Mac).

### Fixed
- Neues Konto und neue Position: Der Name wird erst markiert, wenn das Blatt steht; die Markierung sitzt nicht mehr an der falschen Stelle.

## 2026-12-29 (Version 65: Symbolsuche und Aktiv-Regler)

### Fixed
- Die Symbolauswahl schließt sich nicht mehr, wenn beim Antippen von „Symbol suchen“ die Tastatur erscheint.
- Wird ein Konto oder eine Position über den Regler inaktiv geschaltet, bleibt das Detail bei diesem Eintrag, statt zum nächsten zu springen.

## 2026-12-29 (Version 64: Feinschliff am iPhone)

### Changed
- Das Kästchen der Diagramme erscheint am iPhone nur noch beim seitlichen Wischen und verschwindet beim Loslassen; Scrollen und Antippen zeigen nichts.
- Der Jahreswechsler der Monatsübersicht steht linksbündig.
- Umbrochene Legenden haben einen kleineren Zeilenabstand.
- In der Kopfkarte steht die Beschriftung direkt unter der Zahl, die Veränderung zum Vormonat darunter.
- Am iPhone ist die Hauptzahl so groß wie die anderen Kennzahlen (22 px), und Nachkommastellen sind nirgends mehr kleiner.

## 2026-12-29 (Version 69: Sichern, CSV und Import-Meldungen)

### Changed
- „Exportieren“ öffnet am iPhone (und iPad) das Teilen-Menü, etwa für „In Dateien sichern“. Wird es geschlossen, gilt nichts als gesichert.
- Beim CSV-Format steht am iPhone „auswählen“ statt „hierher ziehen oder klicken“.
- Die Meldung zum Import verschwindet beim Seitenwechsel und beim nächsten Import, statt überall stehen zu bleiben.
- Nach einem gelungenen Import erscheint eine grüne Bestätigung.

## 2026-12-28 (Version 63: fortlaufende Versionsnummer)

### Changed
- Die Version ist jetzt eine fortlaufende Zahl mit Commit („63 · abc1234“), bisher 0.18.0.

## 2026-12-28 (Version 0.18.0: Fenster ohne „Abbrechen“ und „Schließen“)

### Changed
- In allen Fenstern und Blättern mit ✕ entfallen unten „Abbrechen“ und „Schließen“, am Mac und am iPhone. Ausnahme: Lösch-Rückfragen behalten „Abbrechen“.

## 2026-12-28 (Version 0.17.0: Backup-Erinnerung entfernt)

### Removed
- Nach dem Speichern erscheint kein Hinweis mehr, ein Backup zu machen. „Exportieren“ bleibt.

### Fixed
- Der Rebalancing-Rechner meldet fehlende Kurse erst, wenn ein Betrag eingegeben ist, nicht schon beim Öffnen.

## 2026-12-28 (Version 0.16.4: Schließen der Blätter)

### Fixed
- Beim Schließen bleiben weiße Fläche und Abdunklung bis zum Ende sichtbar; vorher schwebte nur die Schrift über der Seite.

## 2026-12-28 (Version 0.16.3: Blätter bei neuen Einträgen)

### Changed
- „Neuer Bestand“ und „Neue Investition“ haben am iPhone unten nur noch „Speichern“; geschlossen wird mit ✕ oder Wischen.
- Das ✕ ist weiß mit kräftigerem Rand und weichem Schatten, damit es sich vom Blatt abhebt.
- Die Monatsauswahl steht am iPhone linksbündig unter der Überschrift.
- Nach „Speichern“ wird die Seite erst neu aufgebaut, wenn das Blatt hinausgeglitten ist.

## 2026-12-28 (Version 0.16.2: Feinschliff der Blätter)

### Changed
- Das ✕ der Blätter am iPhone ist ein runder Glasknopf (44 px).
- Linien unter der Überschrift und über den Knöpfen erscheinen nur, wenn dort Inhalt verdeckt ist.
- Der Rebalancing-Rechner hat am iPhone unten kein „Schließen“ mehr.

## 2026-12-28 (Version 0.16.1: Schließen der Blätter)

### Fixed
- Beim Schließen gleitet das Blatt ganz hinaus und die Abdunklung blendet zu Ende aus, statt vorher abzubrechen.

## 2026-12-28 (Version 0.16.0: Blätter wie in fitlog)

### Changed
- Blätter am iPhone lassen sich am Kopf nach unten wischen und schließen; Eingaben werden dabei verworfen wie bei „Abbrechen“.
- Vom „+“-Menü zum Formular legt sich das neue Blatt ruhig über das alte.
- Eigene, neutrale Abdunklung, stärker gerundete Ecken, die Seite dahinter bleibt beim Wischen stehen.

## 2026-12-28 (Version 0.15.6: Weiche Blätter am iPhone)

### Changed
- Blätter gleiten in 220 ms herein und auch wieder hinaus, die Abdunklung blendet mit (wie in fitlog).

## 2026-12-28 (Version 0.15.5: Wackeln und Sprung am iPhone)

### Fixed
- Felder wackeln beim Antippen nicht mehr nach oben.
- Beim Wechsel vom untersten Feld nach oben springt das Blatt nicht mehr.

## 2026-12-28 (Version 0.15.4: Feldwechsel am iPhone)

### Fixed
- Ein zweites Feld anzutippen, während die Tastatur offen ist, leert das Blatt nicht mehr.

## 2026-12-28 (Version 0.15.3: Antippen von Feldern am iPhone)

### Fixed
- Beim Antippen eines Felds ruckelt das Blatt nicht mehr, weil iOS den Ausschnitt nicht mehr verschiebt.
- „Neue Investition“ und „Rebalancing“ öffnen am iPhone ohne Tastatur.

## 2026-12-28 (Version 0.15.2: Tastatur am iPhone)

### Changed
- Fenster am iPhone bleiben bei offener Tastatur unten stehen; „Abbrechen“ und „Speichern“ liegen dahinter, nur der Inhalt rollt.

## 2026-12-28 (Version 0.15.1: Korrekturen am iPhone)

### Changed
- Die Monatsübersicht am iPhone beginnt wie am Mac mit dem ersten Monat des Jahres.
- Das Werte-Kästchen der Diagramme springt am iPhone ohne Gleiten mit; seitliches Wischen rollt nicht mehr die Seite.

### Fixed
- Fenster am iPhone bleiben bei offener Tastatur vollständig sichtbar, unabhängig davon, wo das gewählte Feld liegt.

## 2026-12-28 (Version 0.15.0: Fenster am iPhone)

### Changed
- Am iPhone erscheinen Fenster als Blätter von unten; „+“, Löschen eines Monats und die Verwaltung von Konten und Positionen sind neu gestaltet ([ADR 0021](decisions/0021-iphone-fenster-als-blaetter.md)).

## 2026-12-27 (Version 0.14.0: Hauptseiten am iPhone)

### Changed
- Depot: erst „Entwicklung“ und „Rendite“, dann die Positionen (Mac und iPhone).
- Am iPhone: Konten als Liste, Positionen in einer Karte, Monatsübersicht zugeklappt mit aufklappbaren Monaten ([ADR 0020](decisions/0020-iphone-aufbau-der-hauptseiten.md)).

## 2026-12-27 (Version 0.13.0: Entwicklung in Konten und Depot)

### Added
- Diagramm „Entwicklung“ auch auf den Seiten Konten (je Konto) und Depot (je Position), mit Schalter 1J / YTD / MAX.

## 2026-12-27 (Version 0.12.2: Überschriften am iPhone)

### Changed
- Seitenüberschriften am iPhone kleiner (22 statt 28 px) und mit 16 statt 28 px Abstand zum Rand.

## 2026-12-27 (Version 0.12.1: Kopfzeile am iPhone)

### Fixed
- Beim Scrollen verschwammen Überschrift und „+“ unter der Statusleiste. Am iPhone scrollt jetzt nur noch der Inhalt darunter ([ADR 0019](decisions/0019-iphone-nur-inhalt-scrollt.md)).

### Changed
- Überschrift und „+“ am iPhone weiter vom Rand, bündig mit den Inhalten der Karten.

## 2026-12-27 (Version 0.12.0: iPhone-Gerüst)

### Added
- Unter 768 px Breite: schwebende Leiste unten (Übersicht, Konten, Depot, Mehr) statt der Sidebar, „+“ oben rechts, Seite „Mehr“ mit Rebalancing, Sicherung und Einstellungen, Abstand zu Kamera-Aussparung und Home-Balken ([ADR 0018](decisions/0018-glas-leiste-am-iphone.md)).

## 2026-12-23 (Version 0.11.1: Paket-Updates)

### Changed
- lucide-react 1.94.0, vite 8.4.4, TypeScript 7.1.2, @types/react 19.3.4. Verhalten unverändert.

## 2026-12-23 (Version 0.11.0: Summen ohne Wert)

### Changed
- Monatstabellen: Eine Summe ohne einen einzigen erfassten Wert zeigt „–“ statt 0,00 €. Im Diagramm hat die Depot-Linie in Monaten ohne Depotwert eine Lücke statt auf null zu fallen ([ADR 0017](decisions/0017-summen-ohne-wert.md)).

## 2026-12-23 (Version 0.10.2: Wertachse der Diagramme)

### Fixed
- Diagramme der Übersicht: Die Beschriftung der Wertachse war auf ganze Tausender gerundet („3T“ für 2.500 €). Die Hilfslinien liegen jetzt in glatten Schritten von mindestens 1.000 €.

## 2026-12-16 (Version 0.10.1: Testkonzept T3 bis T8)

### Fixed
- Eingabefelder: „1e3“, „0x10“ oder „Infinity“ wurden als Zahl angenommen („Infinity“ still als „kein Wert“ gespeichert). Jetzt erscheint die Fehlermeldung.

### Added
- Tests für die Rundreise der Eingabe (T3), für Export und Import ohne Abweichung (T4), für die aus den Bildschirmteilen herausgezogenen Rechnungen (T5) und direkte Tests für bisher nur indirekt geprüfte Funktionen.
- Sperren (T7): Die Projektprüfung schlägt fehl, wenn eine exportierte Funktion in `src/lib/` in keinem Test vorkommt; `npm test` verlangt eine Mindestabdeckung für `src/lib/` und `src/daten/`.
- `npm run gegenprobe` (T8): baut 12 Fehler in eine Kopie ein und prüft, dass die Tests jeden bemerken.

### Changed
- Neuer Kontostand aus CSV, Summen im Rebalancing-Rechner und Übernahme als Investition werden in `src/lib/` gerechnet statt in den Bildschirmteilen. Verhalten unverändert.

## 2026-12-16 (Version 0.10.0: Leere Position neben einem Depotstand)

### Changed
- Steht im Depot eines Monats ein Stand, braucht jede Position mit Investition auch Anteile und Kurs. Sonst lässt sich der Bestand nicht speichern (mit Meldung, welche Position was braucht); ein solcher Monat aus alten Daten zählt nicht in die Berechnungen ([ADR 0016](decisions/0016-leere-position-im-depot.md)). Reine Investitionen ohne Depotstand im Monat bleiben möglich.
- Gefunden durch die Zufallstests: Vorher stimmten Wert, Einsatz und Kursgewinn einer leer gelassenen Position nicht zusammen.

## 2026-12-15 (Testkonzept)

### Added
- Zufallstests (Testkonzept T2, `tests/zufallstests.test.js`): 18 Regeln an je 1000 zufällig erzeugten, erfundenen Datensätzen mit fester Startzahl; bei einem Fehler wird der kleinste verletzende Datensatz gezeigt. Eine Regel (Wert = Einsatz + Kursgewinn bei leer gelassener Position) ist als offene Frage O1 markiert.
- [Referenzdatensatz](referenzdatensatz.md) (Testkonzept T1): erfundener Datensatz über 12 Monate mit allen Sonderfällen und von Hand gerechneten Sollwerten; 9 Tests prüfen Übersicht, Vormonatsvergleich, Depot-Kennzahlen, Rendite und Konten dagegen (`tests/referenzdatensatz.test.js`).
- [Testkonzept](testkonzept.md): Ziel, Grundregeln, Ablauf vor der Veröffentlichung, fachliche Festlegungen (Rendite, unvollständiger Monat), Funktionsverzeichnis, Checklisten für Handprüfung und Geräte sowie Plan zum Ausbau der automatischen Prüfung.
- Die fachlichen Testfälle des Rebalancing-Rechners laufen als automatische Tests mit (`tests/rebalancingFachlich.test.js`).

## 2026-12-15 (Version 0.9.0: Unvollständiger Monat)

### Changed
- Bestand: Anteile und Kurs einer Position gehören zusammen. Fehlt eins von beiden, lässt sich der Bestand nicht speichern (vorher nur eine Warnung, und die Position zählte 0 €). Konten und das ganze Depot dürfen leer bleiben ([ADR 0015](decisions/0015-unvollstaendiger-monat.md)).
- Ein Monat mit unvollständigem Depot (z. B. aus einer älteren Sicherung) zählt nicht in Diagramm, Vormonatsvergleich und Gesamtvermögen; in den Tabellen steht „–“. Seine Konten-Werte bleiben im Konten-Tab sichtbar.

## 2026-12-14 (Version 0.8.0: Vereinheitlicht)

### Fixed
- „1.500“ wird jetzt überall als 1500 gelesen, vorher in den Eingabemasken als 1,5 ([ADR 0014](decisions/0014-zahleneingabe.md)). Felder werden mit Komma vorausgefüllt.
- CSV-Summe: Vorzeichen wie in der übrigen App, eine Null ist grau.

### Changed
- Doppelten Code zusammengelegt: Auswahllisten, Datei-Ablage, Grundlage der beiden Erfassungsmasken, Diagramm der Übersicht, Einstellungen speichern, Wert einer Position. Die nicht mehr benutzte Kontoauswahl ist entfernt.
- Aufgeräumt: vier kleine Symbol-Dateien in die zwei vorhandenen aufgenommen, Unbenutztes entfernt, das Menü „Neuer Eintrag“ nutzt `PopupAuswahl`.

## 2026-12-14 (Version 0.7.0: Farbe des Depots)

### Added
- Unter „Einstellungen“ → „Depot“ lässt sich die Farbe des Depots wählen (Standard: Grün). Sie gilt für die Depot-Karte und die Diagramme der Übersicht und steht in der Sicherung.

## 2026-12-13 (Version 0.6.0)

### Changed
- Version 0.6.0 (CSV-Format je Konto und Paket-Updates); Regel für die Versionsnummer in `CLAUDE.md` festgehalten.

## 2026-12-13 (Paket-Updates)

### Changed
- lucide-react 1.89.0, vite 8.4.2, fake-indexeddb 6.2.9 (Vorschlag von Dependabot).

## 2026-12-13 (Schlankerer CSV-Import)

### Changed
- „Neuer Bestand“: Jedes Konto hat eine kleine Ablagefläche für CSV-Dateien direkt in seiner Zeile. Die Kontoauswahl und die große Fläche entfallen; nach dem Import stehen nur Anzahl und Summe der Buchungen darunter.

## 2026-12-13 (CSV-Format je Konto)

### Added
- CSV-Import für andere Banken: Unter „Einstellungen“ wird je Konto das Format eingerichtet ([ADR 0013](decisions/0013-csv-format-je-konto.md)).

### Removed
- Die automatische Erkennung eines bestimmten Bank-Exports. Jedes Konto braucht einmal ein Format.

### Changed
- CSV-Dateien, die nicht in UTF-8 gespeichert sind, werden richtig gelesen.

## 2026-12-13 (Sprung in den Einstellungen)

### Fixed
- Einstellungen in Safari: Beim Wählen eines Kontos oder einer Position springt die Ansicht nicht mehr nach oben.

## 2026-12-13 (Zielanteil)

### Changed
- Das „%“ beim Zielanteil steht jetzt im Eingabefeld, wie „€“ und „Stk.“ in den Werkzeugen.

## 2026-12-13 (Symbolname)

### Changed
- Das Symbol „Schwellenländer“ heißt jetzt „Sterne“. Die Suche findet es auch weiter unter dem alten Namen.

## 2026-12-13 (Design-System)

### Added
- [Design-System](design-system.md): Tokens, Bausteine und Regeln an einer Stelle ([ADR 0012](decisions/0012-design-system.md)).
- Automatische Prüfung, dass Gestaltungswerte nur als Tokens vorkommen.

### Changed
- Stylesheet in Dateien nach Themen geteilt, fehlende Tokens ergänzt, ungenutzte Regeln entfernt.
- Gemeinsame Bausteine für Karte, Kennzahl, Legende, Hinweiskarte, Warnung, Link-Feld und Blätter-Pfeil. Am Aussehen ändert sich dadurch nichts.
- Danach abgestimmt und sichtbar angeglichen: Kennzahlen wie in der Übersicht, eine Form für alle Meldungskästen, ein Buchstabenabstand für großgeschriebene Überschriften.

## 2026-12-13 (Texte und Aufräumen)

### Changed
- Hinweise ohne aktive Konten oder Positionen nennen „Einstellungen“ statt „Verwaltung“.
- Hinweiskarten ohne Daten haben denselben Abstand wie alle Karten.
- Ein Kursgewinn von genau 0 € ist grau und ohne Plus.
- Farben stehen nur noch als Variablen im Stylesheet (ohne sichtbare Änderung).

## 2026-12-13 (Anzeige von Zahlen und Tabellen)

### Changed
- Balken für Anteil und Ziel überall 8 px hoch und rund (Depot-Karten wie im Rechner).
- Kennzahl-Beschriftungen überall 14 px.
- Prozentwerte überall mit Leerzeichen und Tausenderpunkt („3.150,0 %“).
- Keine Veränderung zum Vormonat erscheint grau, ohne Pfeil und ohne Plus.
- Tabellen: Unter der letzten Zeile eine helle Linie; dunkel bleibt nur die Linie unter den Überschriften.

## 2026-12-13 (Eingaben und Blättern)

### Changed
- Alle Eingabefelder und Auswahlknöpfe sehen aus wie in den Werkzeugen (Höhe, Rundung, Fokusrahmen).
- Beschriftungen über den Feldern überall 14 px (Einstellungen vorher 12 px).
- „Konto für CSV-Import“ ist eine eigene Auswahlliste mit Kontosymbolen wie „Symbol“ und „Farbe“. Escape schließt zuerst nur die Liste.
- Jahres- und Monatswahl haben dieselben schlichten Pfeile.

## 2026-12-13 (Knöpfe und Löschen)

### Changed
- Löschen und Ersetzen sehen überall gleich aus: ein Gefahr-Knopf mit derselben Form und Schrift wie die übrigen Knöpfe, mit Rahmen (fragt erst nach) oder gefüllt (führt aus).
- Monatstabelle: Die Nachfrage heißt „Löschen“ statt „Ja“.
- Kleine Dialoge sind etwas breiter (520 statt 420 px), damit drei Knöpfe in eine Zeile passen.

## 2026-12-13 (Symbol-Kästchen)

### Changed
- Konto- und Positionskarten zeigen die Symbole im farbigen Kästchen wie Rechner und Einstellungen.
- Namen neben den Symbolen in den Werkzeugen in derselben Schrift wie in den Karten der Übersicht (14 px).
- Namen von Konten und Positionen überall fett und dunkel (Karten, Werkzeuge, Einstellungen, Positionstabelle).
- Einstellungen: Auch das Symbol über den Feldern ist so groß wie alle anderen.
- Übersicht: Unter der großen Zahl steht nur noch „Gesamtvermögen“.

## 2026-12-13 (Schriftgrößen)

### Changed
- Nur noch sechs Schriftgrößen (12, 14, 16, 22, 28, 36 px): Kartentitel 16 statt 18 px, Dialogtitel 22 statt 18 px, Gesamtvermögen am Mac 36 statt 50 px, Cent-Stellen auf feste Stufen.
- Cent-Stellen beim Gesamtvermögen in gleicher Stärke und Farbe wie in den Kontokarten.

## 2026-12-13 (Schriftstärken)

### Changed
- Nur noch drei Schriftstärken (400, 500, 650), als Werte `--gewicht-*` neben den Schriftgrößen.

## 2026-12-12 (Rechner: Anteile)

### Changed
- Rechner: Positionen ohne Zielanteil zählen nicht mehr mit; dadurch können sich auch die vorgeschlagenen Käufe ändern ([ADR 0011](decisions/0011-rechenregeln-rebalancing.md)).
- Rechner: Auch „Anteil vorher“ rechnet mit den Kursen aus den Feldern; nur solange ein Kurs fehlt, gilt der gespeicherte Stand.

### Fixed
- Rechner: Der Restbetrag zählt beim „Anteil danach“ nicht mehr zum Depot.

## 2026-12-12 (Arbeitsfenster)

### Changed
- „Neuer Bestand“, „Neue Investition“ und der Rebalancing-Rechner nutzen dasselbe große Fenster: Monatswahl mit Pfeilen, beim Rechner das Ergebnis rechts ([ADR 0010](decisions/0010-arbeitsfenster.md)). Der Rechner schließt nicht mehr bei einem Klick daneben.

### Added
- Rechner: „Als Investition übernehmen“ füllt die Investitionsmaske mit den berechneten Käufen.
- Alle drei Arbeitsfenster zeigen Konten und Positionen mit Symbol-Kästchen wie in den Einstellungen ohne farbige Ränder.
- Rechner: Der heutige Anteil kommt aus dem gespeicherten Bestand; nur Käufe und der Anteil danach rechnen mit den Kursen aus den Feldern.
- Rechner: „Verfügbarer Betrag“ nimmt nur 0 oder positive Beträge an und zeigt zwei Nachkommastellen.
- Neuer Bestand: „Anteile“ nimmt nur 0 oder positive Zahlen an (auch mit Nachkommastellen), Platzhalter „0“, rechts im Feld die Einheit „Stk.“.
- Alle Werkzeuge: Geldfelder zeigen „€“ rechts im Feld, die Überschriften darüber kommen ohne „€“ aus.
- Rechner: Positionen ohne Kauf zeigen nur den heutigen Anteil.
- Rechner: Je Position eine Karte mit dem Kaufbetrag groß und der Stückzahl klein; Käufe stehen oben, die Gesamtsumme steht klein beim Restbetrag.
- Rechner: Positionen mit Zielanteil erscheinen auch ohne hinterlegten Kurs; leere Kursfelder zeigen „z. B. 100“. Gerechnet wird nur mit den Kursen aus den Feldern (vorausgefüllt mit dem letzten verfügbaren); fehlt einer, wird nicht gerechnet. Neue Texte: „Verfügbarer Betrag“, „Investition“, „Restbetrag“, ohne Hinweis zu den Kursen.

## 2026-12-12 (Einstellungen: Feinschliff)

### Changed
- Liste ohne zweite Zeile, Symbol-Suche ohne automatischen Cursor und Lösch-Kreuz mit mehr Abstand zur Lupe, Zielanteil ohne Pfeile, Depot-Link heißt „Link zum Broker“.

## 2026-12-06 (Einstellungen: Liste und Details)

### Changed
- Einstellungen, Konten und Depot: Links steht die Liste der Einträge, rechts die Details des gewählten Eintrags (Name, Symbol, Farbe, Link bzw. Zielanteil, Schalter „Aktiv“, „löschen“). Im schmalen Fenster stehen beide untereinander. Änderungen werden sofort gespeichert. Inaktive Einträge stehen in einer einklappbaren Gruppe „Inaktiv (n)“. Beim Löschen fragt ein Dialog nach und bietet „Stattdessen deaktivieren“ an.
- Symbol und Farbe wählt man in einem aufspringenden Menü über der Seite (Symbole mit Suche, Farben mit Namen). Technik: native Popover-API in `src/components/PopupAuswahl.tsx`, `IconAuswahl.tsx`, `FarbAuswahl.tsx`.
- Die Reihenfolge ändert man am Griff per Maus, Touch oder Tastatur (Leertaste, Pfeiltasten) mit deutschen Ansagen für Screenreader. Neue Bibliothek: `@dnd-kit` (core, sortable, utilities). Gemeinsamer Baustein: `src/components/AssetBereich.tsx`.

## 2026-12-06 (Neue Seite beginnt oben)

### Fixed
- Ein Klick auf einen Sidebar-Eintrag öffnet die Seite jetzt immer ganz oben, statt an der Scroll-Position der vorherigen Seite (`waehleSeite` in `src/App.tsx`). Das gilt auch bei Wechsel über die Adresse (Zurück, Lesezeichen).

## 2026-12-06 (Neu-Zeile bündig)

### Changed
- Einstellungen: In der Zeile „Neu“ steht das Plus genau unter den Griffen der Einträge und der Text „Neu“ genau unter ihren Symbolen (gleiche Spalten wie die Eintragszeilen).

## 2026-12-06 (Sortier-Hinweis entfernt)

### Removed
- Einstellungen: Der Hinweis „Ziehe Einträge am Griff, um die Reihenfolge zu ändern.“ unter Konten und Depot ist entfernt. Das Sortieren per Ziehen am Griff funktioniert unverändert.

## 2026-12-06 (Neu-Zeile statt Eingabefelder)

### Changed
- Einstellungen, Konten und Depot: Die Eingabefelder zum Hinzufügen (Symbol, Name, „Hinzufügen“) sind entfernt. Stattdessen steht unter den Einträgen eine Zeile „Neu“. Ein Klick legt sofort einen neuen Eintrag („Neues Konto“ bzw. „Neue Position“) an, klappt ihn auf und markiert den Namen, damit man gleich tippen kann; Symbol, Farbe, Link und Zielanteil trägt man in derselben Zeile ein.

## 2026-12-06 (Karte „App“ nur mit Version)

### Changed
- Einstellungen: Die Karte „App“ zeigt nur noch die Version. „Geöffnet als“, die Speicher-Auskunft und der Backup-Hinweis sind entfernt. Der dauerhafte Speicher wird beim Start weiterhin angefordert, nur nicht mehr angezeigt.

## 2026-12-06 (Einstellungen als eigene Seite)

### Changed
- „Einstellungen“ ist keine Dialog-Box mehr, sondern eine eigene Seite (Adresse `#einstellungen`) mit den Karten „Konten“, „Depot“ und „App“. Konten und Depot stehen nebeneinander, sobald der Platz reicht. Alle bisherigen Funktionen bleiben: Umbenennen, Symbol, Farbe, Link, Zielanteil, Aktiv/Inaktiv, Löschen mit Rückfrage, Sortieren per Ziehen, Hinzufügen, Depot-Link, App-Angaben. Die Änderungen gelten sofort, einen „Fertig“-Knopf gibt es nicht mehr.
- Der Menüpunkt steht in der Sidebar ganz unten, unter „Importieren“. `VerwaltungModal.tsx` heißt jetzt `EinstellungenTab.tsx`; die Unter-Tabs entfallen.
- Der Update-Hinweis erscheint auf der Einstellungen-Seite wie auf den anderen Seiten (es ist kein Dialog mehr offen).

## 2026-12-06 (Große Symbol-Auswahl)

### Changed
- Konten und Positionen nutzen dieselbe Auswahl von 101 Symbolen (Lucide) mit deutschen Namen, statt je 8. Die Auswahl in den Einstellungen ist ein Raster mit Suchfeld (`src/components/IconAuswahl.tsx`); gesucht wird auch nach Stichwörtern, z. B. „gold“ → Edelstein.
- Alle bisher vergebenen Symbole bleiben gültig, bestehende Konten und Positionen ändern sich nicht. Schlüssel und Namen stehen in `src/lib/iconSchluessel.ts`, die Symbole in `src/lib/iconKatalog.ts`. Schlüssel dürfen nie umbenannt oder entfernt werden.

## 2026-12-06 (Kennzahlen rücken zusammen)

### Changed
- Stehen mehrere Kennzahlen in einer Karte nebeneinander (Kapitalbindung, Rendite), haben sie jetzt einen festen, kleineren Abstand (40 px) statt sich gleichmäßig über die ganze Kartenbreite zu verteilen.

## 2026-12-06 (Depot: Rendite)

### Changed
- Depot: Die Karte „Investition vs. Kursgewinn“ heißt jetzt „Rendite“, „Eingesetztes Kapital“ heißt „Kapitaleinsatz“.
- Die Rendite-Karte mit dem Balken geht über die volle Breite; „Positionen“ steht darunter, ebenfalls in voller Breite (vorher nebeneinander ab 1.280 px).

## 2026-12-06 (X-Achse gleichmäßig beschriftet)

### Changed
- Übersicht: Die X-Achsen zeigen immer den ersten und den letzten Monat, dazwischen gleichmäßig verteilte; rechts entsteht keine Lücke mehr. Der letzte Monat steht rechtsbündig am Rand. Passen alle Monate hin, erscheinen alle. Die Auswahl in `berechneAchsenTicks` und der zugehörige Test sind entsprechend angepasst (vorher: letzter Monat nie beschriftet, feste Schrittweite).
- Die Lücken zwischen den Beschriftungen sind gleich groß: erster Monat linksbündig, letzter rechtsbündig, dazwischen gleichmäßig; die Anzahl wird nach Möglichkeit so gewählt, dass alle Monatsschritte gleich lang sind.

## 2026-12-06 (X-Achsen-Beschriftung passt sich der Breite an)

### Fixed
- Übersicht: Die Monatsbeschriftungen unter den X-Achsen überlagern sich beim Verkleinern des Fensters nicht mehr. Wie viele Beschriftungen erscheinen, richtet sich nach der gemessenen Breite des jeweiligen Diagramms (rund 80 px je Beschriftung); die Datenpunkte bleiben unverändert.

## 2026-12-06 (Diagramme auf einer Höhe)

### Changed
- Neue Regel ([ADR 0009](decisions/0009-layout-grundsaetze.md)): Stehen zwei Diagramme nebeneinander, liegen die x-Achsen beider auf einer Höhe, und Achse bzw. Legende sitzt unten an der Karte. Umgesetzt auf der Übersicht („Entwicklung“ und „Kapitalbindung“).

## 2026-12-06 (Karte „Kapitalbindung“)

### Changed
- Die inneren Kästchen um die Kennzahlen (Liquiditäts- und Investitionsquote in „Kapitalbindung“, Eingesetztes Kapital, Kursgewinn und Gesamtrendite im Depot) sind überall entfernt; die Werte stehen ohne Rahmen direkt in der Karte.
- Übersicht: Die Karte „Konten und Depot“ heißt jetzt „Kapitalbindung“ (zeigt, welcher Teil des Vermögens liquide und welcher gebunden ist). Der Zeitraumschalter trägt denselben Namen.

## 2026-12-06 (Zielabweichungs-Hinweis entfernt)

### Removed
- Depot-Seite: Der Hinweis „Positionsanteile weichen um mehr als 5% vom Zielwert ab“ ist samt Berechnung (`zielAbweichung`) und zugehörigen Testzeilen entfernt. Die Zielmarke und der Zieltext in den Positionskarten bleiben.

## 2026-12-06 (Einheitliche Karten)

### Changed
- Die Kästen für Konten und Depot-Positionen (`.account-card`) sehen auf allen Seiten genauso aus wie die übrigen Karten: gleicher Hintergrund, gleiche Rundung, gleicher Schatten und gleicher Innenabstand.

## 2026-12-05 (Hintergrund bis ganz oben)

### Fixed
- Die äußerste Seitenschicht (`html`, `body`) hat jetzt denselben hellgrauen Hintergrund wie die App. Vorher war sie weiß und blitzte beim Hochschieben auf.

### Documentation
- Titelleiste der Mac-Dock-App bleibt systemgrau: Safari ersetzt sehr helle Leistenfarben (Weiß, Hintergrund-Hellgrau) durch sein Standardgrau; getestet mit Test-App, festgehalten in [ADR 0008](decisions/0008-installierbar-offline.md).

## 2026-12-04 (Dialoge als gemeinsamer Baustein)

### Changed
- Alle Dialoge nutzen einen Baustein (`src/components/Dialog.tsx`, Plan 7.6): Neuer Bestand, Neue Investition, Einstellungen, Rebalancing-Rechner und Import-Vorschau.
- Kopf und Knöpfe bleiben stehen, nur der Inhalt scrollt – „Speichern“ ist immer sichtbar.
- Escape schließt; die Tab-Taste bleibt im Dialog; beim Öffnen springt der Fokus ins erste Feld, beim Schließen zurück zum auslösenden Knopf. Vorleseprogramme erkennen Dialog und Titel.
- Klick neben den Dialog schließt nur Einstellungen und Rechner; Eingabemasken und Import-Vorschau bleiben offen, damit nichts versehentlich verloren geht.
- Die Import-Vorschau ist jetzt ein Dialog mit „Abbrechen“ und „Importieren“ statt eines Kastens über der Seite.
- Die Seiten-Sperre beim offenen Dialog liegt im Baustein statt in App und Rechner.

## 2026-12-04 (Depot als Karten-Raster)

### Changed
- Die Seite „Depot“ besteht aus Kopfkarte „Depotwert“, Positionskarten (Warnhinweis zur Zielabweichung direkt darunter), „Investition vs. Kursgewinn“, „Positionen“ und Monatsübersicht als eigene Karten (Plan 7.5). Damit sind alle drei Seiten umgestellt.
- „Investition vs. Kursgewinn“: eingesetztes Kapital, Kursgewinn und Gesamtrendite als einzelne Boxen.
- Im Fenster ab 1.280 px stehen „Investition vs. Kursgewinn“ (schmal) und „Positionen“ (breit) nebeneinander, sonst untereinander.
- Positionskarte als eigener Baustein (`src/components/PositionsKarte.tsx`); die große Inhaltskarte und nicht mehr genutzte Gestaltungsregeln entfernt.
- Alle 97 Zahlen der Seite mit Testdaten vorher und nachher verglichen: unverändert.

## 2026-12-04 (Konten als Karten-Raster)

### Changed
- Die Seite „Konten“ besteht aus Kopfkarte, Kontokarten und Monatsübersicht als eigene Karten, wie die Übersicht (Plan 7.4). Inhalt unverändert; alle Zahlen mit Testdaten vorher und nachher verglichen.
- Kopfkarte und Kontokarte sind gemeinsame Bausteine (`src/components/KopfKarte.tsx`, `src/components/KontoKarte.tsx`) für Übersicht und Konten.
- Bearbeiten und Löschen in den Monatstabellen mit größerer Klickfläche (32 px).
- Leer-Hinweise nennen „Neuer Eintrag“.

## 2026-12-04 (Übersicht als Karten-Raster)

### Changed
- Die Übersicht besteht aus einzelnen Karten mit kleinen Abständen: Gesamtvermögen, Kontokarten, „Entwicklung“, „Konten und Depot“ und Monatsübersicht (Plan 7.3).
- Die beiden Diagramme stehen nebeneinander, sobald der Platz reicht (Fenster ab ca. 1.350 px), sonst untereinander; etwas höher als bisher.
- Jedes Diagramm hat einen eigenen Zeitraum-Schalter (1J / YTD / MAX).
- Liquiditäts- und Investitionsquote stehen als eigene Boxen über dem Diagramm „Konten und Depot“.
- Leer-Hinweis nennt „Neuer Eintrag“ statt des früheren „+“-Knopfs. Alle Zahlen der Übersicht mit Testdaten vorher und nachher verglichen: unverändert.

## 2026-12-04 (Gerüst mit Sidebar)

### Changed
- Sidebar links statt Reitern und Menüs oben: „Neuer Eintrag“, Übersicht, Konten, Depot, Werkzeuge (Rebalancing, Einstellungen), unten Exportieren und Importieren (Plan 7.2, [ADR 0009](decisions/0009-layout-grundsaetze.md)).
- Inhalt über die volle Fensterbreite statt höchstens 880 px; Kopfzeile je Seite mit Titel, „Stand“ und „Zuletzt geändert“.
- Im schmalen Mac-Fenster (unter 1100 px) zeigt die Sidebar nur Symbole; der Name erscheint beim Darüberfahren oder per Tastatur.
- Die gewählte Seite steht in der Adresse (`#konten`, `#depot`) und bleibt beim Neuladen erhalten (`src/lib/seiten.ts`, 3 Tests, insgesamt 113).

### Removed
- Der lange Hilfetext unter dem Inhalt.

## 2026-12-04 (Layout-Fundament)

### Changed
- Design-Tokens für Abstände, Schriftgrößen, Rundungen und Schatten an einer Stelle in `src/styles/global.css`; alle Einzelwerte im CSS und in den Bildschirmteilen darauf umgestellt ([ADR 0009](decisions/0009-layout-grundsaetze.md), Plan 7.1).
- Schrift etwas größer: kleinste Schrift 12 px statt 10 px, Text und Tabellen 14 px statt 12–13 px; aus 14 Schriftgrößen werden 8 Stufen.
- Alle Eingabefelder mit 16 px Schrift (das iPhone zoomt sonst beim Antippen hinein).
- Breiten-Grenze für die iPhone-Darstellung bei 768 px statt 560 px.

## 2026-12-04 (Version 0.5.1)

### Changed
- Das Fenster hinter Menü → Einstellungen heißt jetzt auch „Einstellungen“ (vorher „Konten & Depot verwalten“). Zugleich der erste Update-Test auf iPhone und Mac (Plan 6.4).
- Update-Test bestanden: 0.5.1 kam auf iPhone und Mac mit dem Hinweis „Neu laden“ an, Testdaten blieben erhalten. Phase 6 abgeschlossen; ADR 0008 entsprechend ergänzt.

## 2026-12-04 (Installierbare App, Version 0.5.0)

### Added
- Installierbar auf iPhone und Mac: Manifest mit Name „Vermora“ und den vorhandenen Symbolen, iPhone-Angaben für Vollbild und Statusleiste ([ADR 0008](decisions/0008-installierbar-offline.md)).
- Offline-Betrieb: Ein Service Worker hält alle Dateien der App auf dem Gerät vor.
- Hinweis „Neue Version – Neu laden“; neu geladen wird nur auf Tippen und nie, während ein Dialog offen ist. Beim Zurückholen der App wird nach Updates gefragt.
- Dauerhafter Speicher wird beim Start erbeten (`src/daten/speicher.ts`); neuer Bereich „App“ in den Einstellungen mit Version, Fensterart und Speicherstatus. 4 Tests (insgesamt 110).
- Baustein `vite-plugin-pwa` 2.0.0; `glob` und `minimatch` darin per `overrides` auf Versionen ohne bekannte Lücken (`npm audit`: 0).

### Changed
- Seitentitel „Vermora“ statt „Vermögensübersicht“. Version 0.5.0.

## 2026-12-04 (Schutzregel)

### Added
- Content-Security-Policy in der gebauten App ([ADR 0007](decisions/0007-schutzregel-csp.md)): nur eigene Dateien und Verbindungen zur eigenen Adresse, kein eingebetteter Code; dazu `no-referrer`. 2 Tests (insgesamt 106).
- Im Browser geprüft: alle Bereiche, Diagramm-Tooltips, Menü, Rebalancing, Eingabe, Export und Import funktionieren ohne Verstoß; fremde Skripte, eingebetteter Code und Stile, fremde Bilder und das Senden an fremde Adressen werden blockiert.

### Changed
- ADR 0001 als umgesetzt markiert.

## 2026-12-04 (Automatisch prüfen und veröffentlichen)

### Added
- GitHub-Ablauf `.github/workflows/veroeffentlichen.yml`: bei jeder Änderung an `main` Repo-Prüfung, Typprüfung, Tests und Bau, danach Veröffentlichung auf GitHub Pages; bei Änderungsvorschlägen nur Prüfung. Bausteine auf feste Commits festgelegt, nur nötige Rechte, ohne Paket-Installationsskripte.
- Dependabot (`.github/dependabot.yml`): wöchentliche Update-Vorschläge für npm-Pakete und GitHub-Bausteine.

### Changed
- Gebaut wird für den Unterordner `/vermora/` (auch `npm run preview`); `npm run dev` bleibt unverändert.

## 2026-12-04 (Vorbereitung für GitHub)

### Added
- Lizenztext der Schrift IBM Plex Sans (`public/fonts/OFL.txt`, SIL Open Font License 1.1), wie die Lizenz es bei Weitergabe verlangt; Hinweis im README.

### Changed
- README: Für den Code von Vermora gibt es bewusst keine offene Lizenz.

## 2026-12-04 (Umzug der Daten geprüft)

### Changed
- Für den Datenumzug gab es vorübergehend einen Vergleich alter und neuer Sicherungen im Terminal (Plan 4.3). Die Nutzerperson hat damit ihre echten Daten selbst verglichen: Ergebnis „stimmt“ (Plan 4.4). Danach wurde das Skript auf ihren Wunsch wieder entfernt; es ist nie in `main` gelandet.

## 2026-12-04 (Warnung beim Import und Backup-Erinnerung)

### Added
- Warnung in der Import-Vorschau, wenn auf dem Gerät nach dem Stand der Datei etwas geändert wurde oder die Datei keinen Zeitpunkt enthält, mit Knopf „Aktuellen Stand zuerst sichern“.
- Hinweis nach dem Speichern eines Monats, ein Backup zu machen („Jetzt sichern“ oder schließen).
- 6 Tests (insgesamt 104); Gegenprobe mit zwei absichtlichen Fehlern.

### Changed
- Ein Import merkt sich den Stand der Datei als letzte Änderung des Geräts (statt des Importzeitpunkts), damit dieselbe Datei später nicht als älter gilt.

## 2026-12-04 (Backup-Format mit Vorschau)

### Added
- Export mit Kopf nach ADR 0005 (`app`, `formatVersion`, `exportedAt`, `geraet`), darunter die Daten wie bisher (`src/daten/backup.ts`).
- Vorschau vor jedem Import: Herkunft (Zeitpunkt und Gerät oder „älteres Format“), Anzahl und Zeitraum der Monate, Konten und Positionen. Erst „Ja“ ersetzt die Daten, in einer Transaktion.
- Prüfung schon beim Auswählen der Datei: unlesbare Dateien, Dateien anderer Apps, neuere Formatversionen, kaputte Listen sowie unlesbare oder doppelte Monate werden mit verständlicher Meldung abgelehnt.
- 10 Tests mit erfundenen Dateien (`tests/backup.test.js`), darunter Export → Import ergibt denselben Stand; Gegenprobe mit zwei absichtlichen Fehlern.

### Changed
- Dateien im bisherigen Format ohne Kopf (bisherige Mac-App) werden weiter gelesen.

## 2026-12-04 (`shared/` eingeordnet)

### Changed
- Die vier Dateien aus `shared/` (Monate, Farben, Konto- und Positionssymbole) liegen jetzt in `src/lib/`; der Ordner `shared/` entfällt, da es keinen Server mehr gibt, der sie mitbenutzt. Nur Verweise angepasst, Inhalt unverändert: 89 Tests grün, 13 Ansichten gleich.

## 2026-12-04 (Bildschirmteile in TypeScript)

### Changed
- Alle Bildschirmteile (`src/App.tsx`, `src/main.tsx`, `src/components/*.tsx`) sind TypeScript und werden streng geprüft; die Übergangseinstellung für JavaScript-Dateien in `tsconfig.json` ist entfernt. Verhalten unverändert: 13 Ansichten und alle Diagramm-Tooltips gleich wie vorher; Bestand, Investition, Kurs-Warnung, CSV-Abgleich, Löschen, Verwaltung (anlegen, umbenennen, Farbe, Link, aktiv, Zielanteil, sortieren, löschen) und Import über die Bedienelemente mit erfundenen Daten geprüft.
- `startMonat` und `fehlertext` aus den Masken nach `src/lib/eingabeHelpers.ts` ausgelagert (mit Tests).

### Fixed
- Rebalancing-Rechner: Eine Position mit Zielanteil, aber ohne hinterlegten Kurs, brach den Rechner ab; das Kursfeld bleibt jetzt leer.

## 2026-12-04 (Server entfernt)

### Removed
- Der frühere Server (`server/db.js`, `server/index.js`, `server/routes.js`) und die Pakete `express`, `better-sqlite3` und `concurrently`; dazu die Weiterleitung `/api` in `vite.config.js`. `npm run dev` startet nur noch Vite, neu ist `npm run preview` für die fertig gebaute App. Ein lokaler Datenordner `server/data/` bleibt unberührt und kann von Hand gelöscht werden.

## 2026-12-04 (App speichert im Browser)

### Changed
- Die Oberfläche nutzt die Datenschicht im Browser (`src/daten/api.ts`) statt des Servers; `src/lib/api.js` entfernt. Export erzeugt die Datei jetzt im Browser, im bisherigen Format und mit dem bisherigen Dateinamen.
- Getrennte Datenbanken für Entwicklung (`vermora-dev`) und fertige App (`vermora`).
- Geprüft mit erfundenen Daten: 13 Ansichten gleich wie mit dem Server; Bestand, Investition, Löschen je Tab, Verwaltung (anlegen, umbenennen, Link, aktiv, Farbe, löschen), Export, Import und Ablehnen einer kaputten Datei über die Bedienelemente.

## 2026-12-04 (Datenschicht im Browser)

### Added
- Datenbank im Browser mit Dexie (`src/daten/datenbank.ts`) nach dem neuen Datenmodell und eine Datenschicht mit denselben Befehlen wie die bisherige Server-Verbindung (`src/daten/datenschicht.ts`). Die App nutzt sie noch nicht.
- Umwandlung „Jun 26“ ↔ `2026-06` in `shared/monat.ts`.
- 20 Tests mit nachgebautem Browser-Speicher (`fake-indexeddb`), jetzt 87; Gegenprobe mit zwei absichtlichen Fehlern erkannt.

## 2026-12-04 (Große Versionssprünge)

### Changed
- `lucide-react` 1, React 19 (mit Typbeschreibungen 19), Vite 8 mit `@vitejs/plugin-react` 6, Recharts 3 – je einzeln aktualisiert und geprüft. `npm audit` meldet 0 Lücken.
- Recharts 3: Die neue Tastatur-Bedienung der Diagramme ist vorerst ausgeschaltet (`accessibilityLayer={false}`), damit sich nichts ändert. Achsen werden jetzt über den Flächen gezeichnet; sonst sind die Diagramme und die Hinweise beim Darüberfahren gleich.
- Die gebaute App läuft ab Safari 16.4 (iPhone ab iOS 16.4).
- Express, SQLite und `concurrently` bewusst nicht aktualisiert, da sie in Phase 3 entfallen.

## 2026-12-02 (Eingaben und CSV-Abgleich robuster)

### Changed
- Eingabemasken verstehen Tausenderpunkte vor dem Komma („1.234,56“). Ohne Komma bleibt der Punkt wie bisher Dezimalzeichen („12.5“), damit gespeicherte Werte unverändert wieder gespeichert werden können.
- Bestandsmaske warnt beim Speichern, wenn zu Anteilen der Kurs fehlt (die Position zählt sonst als 0 €). Speichern bleibt mit „Trotzdem speichern“ möglich.
- CSV-Abgleich: Zellen in Anführungszeichen werden als Ganzes gelesen – Beträge wie "12,50" in Dateien mit Komma-Trenner stimmen, und ein Semikolon im Verwendungszweck verschiebt die Spalten nicht mehr.
- CSV-Abgleich: Ist der letzte frühere Kontostand bewusst leer gelassen, wird nicht mehr mit 0 € gerechnet, sondern ein Hinweis gezeigt.

### Added
- 5 Tests (jetzt 67); ein Test mit Freigabe an das neue Verhalten angepasst.

## 2026-12-02 (Rechenlogik auf TypeScript umgestellt)

### Changed
- Die 16 Rechendateien in `src/lib/` und die 4 Dateien in `shared/` sind jetzt `.ts` und werden streng geprüft. Gemeinsame Datentypen in `src/lib/typen.ts` („kein Wert“ = `null`). `src/lib/api.js` und die Bildschirmteile bleiben vorerst JavaScript (Phase 3). Verhalten unverändert: 62 Tests grün, 13 Ansichten mit erfundenen Beispieldaten vorher und nachher Zeichen für Zeichen gleich; der alte Server startet weiter (Node liest die `.ts`-Dateien direkt).

## 2026-12-02 (Rechnungen aus den Bildschirmteilen ausgelagert)

### Changed
- Rechnungen aus Übersicht, Konten- und Depot-Tab, Rebalancing, CSV-Abgleich und App-Rahmen in eigene Dateien verschoben: `src/lib/monatsauswahl.js`, `vergleich.js`, `uebersicht.js`, `depotKennzahlen.js`, `kontenKennzahlen.js`, `rebalancingEingabe.js`. Verhalten unverändert: 13 Ansichten mit erfundenen Beispieldaten vorher und nachher Zeichen für Zeichen gleich.

### Added
- 19 weitere Tests (jetzt 62). Erfundene Beispieldaten für Browser-Vergleiche in `tests/fixtures/`.

## 2026-12-02 (Tests für die Rechenlogik)

### Added
- 43 Tests mit erfundenen Daten für Berechnungen, Investitionsverlauf/Kursgewinn, Rebalancing, CSV-Umsätze, Monate, Formatierung und Eingaben (`tests/`, `npm test`). Laufen auch vor jedem Commit.

## 2026-12-02 (Sicherheitsupdates)

### Security
- Kleine Updates innerhalb der Hauptversionen (u. a. `vite` 6.4.6, `concurrently` 9.2.5, `express` 4.22.3 und abhängige Pakete). `npm audit` meldet 0 Lücken. Große Versionssprünge (React 19, Vite 8, Recharts 3, lucide-react 1) folgen getrennt nach Phase 2.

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
