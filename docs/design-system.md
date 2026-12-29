# Design-System

Wie die Oberfläche von Vermora aussieht und woraus sie zusammengesetzt ist. Vor jeder Änderung an der Gestaltung hier nachsehen; neue Bausteine und Regeln hier eintragen. Hintergründe: [ADR 0009](decisions/0009-layout-grundsaetze.md), [ADR 0010](decisions/0010-arbeitsfenster.md), [ADR 0012](decisions/0012-design-system.md).

## Grundregeln

1. **Werte stehen nur als Tokens** (CSS-Variablen) in `src/styles/tokens.css`. Fehlt ein Wert, kommt dort ein Token dazu.
2. **Erst vorhandene Bausteine nehmen**, dann erweitern, erst zuletzt neu bauen.
3. **Grün und Rot heißen Gewinn und Verlust** (oder Löschen und Warnung). Keine Veränderung ist grau, ohne Pfeil und ohne Plus.
4. **Nichts nur per Maus:** Was beim Darüberfahren erscheint, steht auch als Text da.
5. **Eine Breiten-Grenze:** unter 768 px iPhone, darüber Mac. Unter 1100 px zeigt die Seitenleiste nur Symbole.
6. **Sichtbare Änderungen** werden vorher einzeln mit der Nutzerperson abgestimmt.
7. **Nichts lässt sich markieren** außer dem Text in Eingabefeldern (`grundlagen.css`).

`tests/designSystem.test.js` prüft Regel 1 bei jedem Commit.

## Tokens

| Gruppe | Tokens | Werte |
|---|---|---|
| Abstände | `--abstand-05` bis `--abstand-12` | 2–48 px; Zahl im Namen mal 4 |
| Schriftgrößen | `--schrift-klein`, `-text`, `-betont`, `-kennzahl`, `-seite`, `-haupt` | 12, 14, 16, 22, 28, 36 px |
| Schriftstärken | `--gewicht-normal`, `-mittel`, `-stark` | 400, 500, 650 |
| Schriftart | `--schrift-art` | IBM Plex Sans |
| Zeilenhöhen | `--zeile-zahl`, `-titel`, `-hinweis`, `-text`, `-luftig` | 1 bis 1,6 |
| Buchstabenabstand | `--sperrung-*` (weiter), `--enge-*` (enger) | siehe Datei |
| Rundungen | `--rundung-punkt`, `-balken`, `-xs`, `-s`, `-m`, `-l`, `-xl`, `-voll` | 2, 4, 6, 8, 10, 12, 16 px, rund |
| Höhen | `--hoehe-zeile`, `-touch`, `-klein`, `-leiste`, `-verlauf` | 48, 44, 32, 66, 140 px |
| Glas | `--glas-flaeche`, `-rand`, `-zeiger`, `-schatten`, `-unschaerfe` | nur für die Tab-Leiste |
| Ebenen | `--ebene-gezogen`, `-sidebar`, `-menue`, `-dialog`, `-tooltip` | 2 bis 60 |
| Schatten | `--schatten-karte`, `--schatten-menue` | |
| Farben | bei `.ledger-root`: Grundfarben, Gewinn/Verlust, Knöpfe, Warnungen, Kontofarben | |
| Symbolgrößen | `SYMBOL` in `src/lib/symbolGroessen.ts` | 13, 14, 16, 18, 24 px |

In `@media`-Regeln wirken CSS-Variablen nicht; dort stehen 767 px und 1099 px direkt. Die Diagrammbibliothek braucht Zahlen: Die Achsenschrift steht als Konstante in `src/components/ZeitDiagramm.tsx`.

## Stildateien

`src/styles/global.css` bindet alles ein. Die Reihenfolge zählt.

| Datei | Inhalt |
|---|---|
| `tokens.css` | Schriftdatei, alle Tokens und Farben |
| `grundlagen.css` | Grundstile, Karte, Segment-Knöpfe, Menüeinträge, Ton-Klassen |
| `geruest.css` | Seitenleiste, Kopfzeile, Seiten- und Diagrammraster |
| `iphone.css` | Unter 768 px: Tab-Leiste, „+“, Seite „Mehr“, Safe-Areas |
| `anzeigen.css` | Zahlen, Karteninhalte, Balken, Legende, Tabellen, Hinweise |
| `dialoge.css` | Dialog, Arbeitsfenster, CSV-Import |
| `bedienelemente.css` | Symbolknöpfe, Felder, Warnung, Knöpfe mit Text |
| `einstellungen.css` | Liste und Detail, Auswahllisten |
| `abschluss.css` | Lade- und Fehlerbild, iPhone-Anpassungen |

## Bausteine

Alle in `src/components/`.

### Seiten

| Baustein | Wofür |
|---|---|
| `Karte` | Karte mit Überschrift – der Normalfall für jeden Seitenabschnitt |
| `KopfKarte` | Große Zahl einer Seite, direkt darunter die Beschriftung, dazu die Veränderung zum Vormonat; am iPhone in `--schrift-kennzahl` |
| `KontoKarte`, `PositionsKarte` | Ein Konto bzw. eine Position |
| `Kennzahl` | Wert mit Beschriftung, in einer `.kennzahl-reihe` |
| `Legende` | Farbpunkte mit Namen unter Diagramm oder Balken; am iPhone umbrochene Zeilen mit `--abstand-15` |
| `MonatsTabelle` | Karte „Monatsübersicht“: am Mac Tabelle, am iPhone aufklappbar mit linksbündiger Jahreswahl |
| `NeuEintragBlatt` | „+“ am iPhone: Neuer Bestand oder Neue Investition |
| `KontoListe` | Kontokarten: am Mac nebeneinander, am iPhone eine Liste |
| `LeerHinweis` | Karte, solange Daten fehlen |
| `TabLeiste` | Schwebende Glas-Leiste am iPhone ([ADR 0018](decisions/0018-glas-leiste-am-iphone.md)) |
| `MehrSeite` | Seite „Mehr“: Werkzeuge, Sicherung, Einstellungen |
| `NeuEintragEintraege` | Menü „Neuer Eintrag“ in Sidebar und hinter „+“ |
| `ZeitDiagramm` | Flächendiagramm über die Monate |
| `EntwicklungsKarte` | Karte „Entwicklung“ mit Schalter, Diagramm und Legende (Übersicht, Konten, Depot) |
| `ZeitraumSchalter` | Schalter 1J / YTD / MAX |

Diagramme nebeneinander nutzen `.diagramm-karte`, damit die x-Achsen auf einer Höhe liegen.

### Fenster und Eingaben

| Baustein | Wofür |
|---|---|
| `Dialog` | Jedes Fenster: Kopf und Knöpfe fest, Escape, Fokus bleibt drin |
| `Arbeitsfenster` | Erfassen und Rechnen ([ADR 0010](decisions/0010-arbeitsfenster.md)) |
| `PopupAuswahl` | Aufklappende Auswahl (Pfeiltasten, Pos1/Ende); darauf bauen `FarbAuswahl`, `IconAuswahl` und das Menü „Neuer Eintrag“ |
| `AuswahlListe` | Einträge mit Haken in einer aufklappenden Auswahl |
| `MitEinheit` | Eingabefeld mit „€“, „Stk.“ oder „%“ im Feld |
| `LinkFeld` | Adresse mit Knopf zum Öffnen |
| `CsvImportKonto` | Kontozeile mit kleiner CSV-Ablagefläche (`.csv-ablage`); unter 768 px nur das Symbol |
| `CsvFormatFeld`, `CsvKonfigurator` | CSV-Format eines Kontos anzeigen und einrichten |
| `BlaetterKnopf` | Pfeil für Jahr und Monat |
| `Warnung` | Gelber Kasten mit Warnzeichen: Speichern überschreibt etwas. Gelbe Kästen ohne Zeichen (Import, CSV-Format) nutzen nur die Klasse `warn-box` |
| `Avatar`, `SymbolName` | Symbol im farbigen Kästchen, mit Namen |

Am iPhone ist jedes Fenster ein Blatt von unten ([ADR 0021](decisions/0021-iphone-fenster-als-blaetter.md)). Blatt und Abdunklung (`--schleier`) gleiten in `--dauer-blatt` herein und hinaus, wie in fitlog; bei „Bewegung reduzieren“ ohne Bewegung. Wischen am Kopf, Wechsel zwischen zwei Blättern und gesperrter Hintergrund stecken in `src/components/useBlatt.ts`. Das ✕ ist ein runder Glasknopf; Linien am Kopf und über den Knöpfen erscheinen nur, wenn dort Inhalt verdeckt ist.

Felder stehen in `.field` (Fenster) oder `.asset-feld` (Einstellungen) und sehen gleich aus. Beschriftung 14 px darüber.

## Knöpfe

| Klasse | Wofür |
|---|---|
| `btn-primary` | Die eine Hauptaktion (Speichern) |
| `btn-secondary` | Nebenaktionen (Fenster mit ✕ haben kein „Abbrechen“ oder „Schließen“, außer Lösch-Rückfragen ohne andere Nebenaktion; beim Löschen eines Kontos oder einer Position steht „Stattdessen deaktivieren“ da) |
| `btn-gefahr` | Löschen oder Ersetzen, das erst nachfragt (roter Rahmen) |
| `btn-gefahr gefuellt` | Führt das Löschen oder Ersetzen aus |
| Zusatz `klein` | Nachfrage innerhalb einer Tabellenzeile |
| `tab-btn` | Umschalter, z. B. Zeitraum |
| `icon-btn` | Nur Symbol; braucht immer eine Beschriftung (`aria-label`) |

In Nachfragen heißt der Knopf wie die Aktion („Löschen“, nicht „Ja“).

## Meldungen

Alle Meldungskästen haben dieselbe Form (10 px Rundung, 10/12 px Innenabstand): `warn-box` (Folgen einer Aktion, gelb), `backup-hinweis` (Update, weiß), `save-ok` (Import gelungen, grün), `csv-ergebnis` (CSV-Import ohne Ergebnis oder mit Fehler, auch beim Einrichten des Formats), `save-error` (Fehler, rot). Fehler direkt an einem Formular sind nur roter Text (`form-error`). Liegt der Fehler an bestimmten Eingabefeldern, bekommen diese zusätzlich einen roten Rahmen (`aria-invalid`). Ebenso das leere Kontofeld, wenn die CSV-Datei keine Umsätze für den Monat enthält. Können die Daten nicht geladen werden, bleiben Kopf und Menü stehen; statt des Inhalts folgen `save-error`, der technische Grund klein und grau (`ladefehler-grund`) und „Neu laden“.

## Zahlen und Texte

- Beträge mit `fmtEURFull` oder `Geldbetrag`, Prozente mit `fmtPct` („3.150,0 %“), Ziffern in gleicher Breite (Klasse `num`).
- Ton eines Werts mit `tonKlasse` (`ton-gut`, `ton-schlecht`, `ton-neutral`).
- „Kein Wert“ ist ein Strich, nicht 0.
- Seiten und Bereiche heißen im Text so wie im Menü („Einstellungen“).
