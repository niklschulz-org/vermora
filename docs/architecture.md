# Architektur

## Heute

Eine reine Browser-App ohne eigenen Server, hervorgegangen aus der bisherigen lokalen Mac-Anwendung:

- **Oberfläche:** React 19 mit Vite 8, Diagramme mit Recharts 3, Symbole mit lucide-react 1, Stile nach Themen in `src/styles/` (Einstieg `global.css`).
- **Gestaltung:** Abstände, Schriftgrößen, Rundungen und Schatten als Design-Tokens in `src/styles/tokens.css` (Bausteine und Regeln: [Design-System](design-system.md)), eine Breiten-Grenze (unter 768 px = iPhone), Eingabefelder mit 16 px ([ADR 0009](decisions/0009-layout-grundsaetze.md)). Gerüst: Sidebar links (`src/components/Sidebar.tsx`, im Fenster unter 1100 px nur Symbole), Inhalt über die volle Breite mit Kopfzeile je Seite; die Seiten stehen in `src/lib/seiten.ts` und in der Adresse (`#konten`, `#depot`, `#einstellungen`). Unter 768 px ersetzt eine Glas-Leiste (`src/components/TabLeiste.tsx`, Seite „Mehr“ unter `#mehr`) die Sidebar ([ADR 0018](decisions/0018-glas-leiste-am-iphone.md)). „Einstellungen“ ist eine eigene Seite (`src/components/EinstellungenTab.tsx` mit Karten Konten, Depot und App; Konten und Depot nutzen `AssetBereich` als Liste mit Details, Sortieren per `@dnd-kit`, Symbol und Farbe in Popover-Menüs; die Depot-Karte hat zusätzlich die Farbe des Depots, gespeichert in `einstellungen` und Teil der Sicherung) und steht in der Sidebar ganz unten, nicht bei den Hauptseiten. Seiten bestehen aus einzelnen Karten (`.seiten-raster`, `.karte`, `.diagramm-raster`); umgestellt sind alle Seiten. Gemeinsame Bausteine: `KopfKarte`, `KontoKarte`, `PositionsKarte` und `Dialog` (fester Kopf und Fuß, Escape, Fokus bleibt im Dialog; Klick daneben schließt nur Dialoge ohne Eingabe). Bestand, Investition und Rebalancing nutzen darauf aufbauend ein gemeinsames `Arbeitsfenster` ([ADR 0010](decisions/0010-arbeitsfenster.md)).
- **Daten:** im Browser (IndexedDB über Dexie), angesprochen ausschließlich über `src/daten/api.ts` (siehe unten). Der frühere Server (Express mit SQLite) ist entfernt; `npm run dev` startet nur noch Vite.
- **Rechenlogik:** frei von der Oberfläche in `src/lib/` (Berechnungen, Investitionen, Rebalancing, CSV-Umsätze, Formatierung, Monatsformat, dazu Monatsauswahl, Vormonatsvergleich und die Kennzahlen von Übersicht, Konten- und Depot-Tab sowie die Diagrammdaten für „Entwicklung“ in `verlauf.ts`). Die Bildschirmteile rechnen selbst nichts mehr Wesentliches. Abgesichert durch Tests in `tests/`; die gemeinsamen Datentypen stehen in `src/lib/typen.ts`. In den Bildschirmteilen wird nicht gerechnet; jede Funktion in `src/lib/` hat einen Test (Prüfskript), `npm test` verlangt eine Mindestabdeckung ([Testkonzept](testkonzept.md)).
- **CSV-Abgleich:** Jedes Konto braucht ein eingerichtetes Format (`src/lib/csvFormat.ts`, Konfigurator `src/components/CsvKonfigurator.tsx`, [ADR 0013](decisions/0013-csv-format-je-konto.md)).
- **Teilweise erfasster Monat:** Sobald ein Wert eingetragen ist, zählt der Monat mit den vorhandenen Werten ([ADR 0023](decisions/0023-gesamtvermoegen-ab-einem-wert.md)). Bei jeder Depotposition gehören Anteile und Kurs zusammen; sonst wird der Bestand nicht gespeichert ([ADR 0015](decisions/0015-unvollstaendiger-monat.md)). Investitionen lassen sich immer speichern ([ADR 0024](decisions/0024-investition-ohne-bestand-speichern.md)).
- **Zahleneingabe:** eine Regel für alle Felder (`parseNum`, [ADR 0014](decisions/0014-zahleneingabe.md)).
- **Sprache:** der gesamte Code in `src/` ist TypeScript (`.ts`, Bildschirmteile `.tsx`) und wird bei jedem Commit streng geprüft. Die Prüfung der Bildschirmteile sichern die Typprüfung und der Vergleich der 13 Ansichten im Browser ab; Rechentests gibt es für die ausgelagerte Logik. Was vor einer Veröffentlichung geprüft wird, steht im [Testkonzept](testkonzept.md).
- **Datenformat:** gespeichert nach dem neuen Datenmodell (eine Zeile je Wert); die Oberfläche bekommt es weiter im bisherigen Format (ein Eintrag je Monat).
- **Auslieferung:** GitHub Pages unter `https://niklschulz-org.github.io/vermora/` ([ADR 0001](decisions/0001-github-pages-eigene-organisation.md)). Der Ablauf `.github/workflows/veroeffentlichen.yml` läuft bei jeder Änderung an `main`: Repo-Prüfung, Typprüfung, Tests, Bau – nur wenn alles besteht, wird veröffentlicht; bei Änderungsvorschlägen wird nur geprüft. Fremde Bausteine sind auf feste Commits festgelegt, der Ablauf hat nur Leserechte (Veröffentlichen allein im letzten Schritt), Paket-Installationsskripte laufen nicht. Gebaut wird für den Unterordner `/vermora/` (`vite.config.js`, gilt für `build` und `preview`; `npm run dev` bleibt unter `/`). Dependabot schlägt wöchentlich Updates vor (`.github/dependabot.yml`), nichts wird automatisch übernommen.
- **Schutzregel:** Content-Security-Policy als Meta-Tag in der gebauten Startseite ([ADR 0007](decisions/0007-schutzregel-csp.md)): nur eigene Dateien und Verbindungen zur eigenen Adresse, kein eingebetteter Code, keine Formulare an fremde Adressen; dazu `no-referrer`. Nicht in `npm run dev`.
- **Installierbar und offline:** `vite-plugin-pwa` erzeugt beim Bauen Manifest (`manifest.webmanifest`, Name „Vermora“) und Service Worker (`sw.js`), der alle Dateien der App auf dem Gerät vorhält ([ADR 0008](decisions/0008-installierbar-offline.md)). Neue Versionen bietet `src/components/UpdateHinweis.tsx` mit „Neu laden“ an, nie während ein Dialog offen ist. `src/daten/speicher.ts` bittet beim Start um dauerhaften Speicher; Die Einstellungen-Seite zeigt in der Karte „App“ nur die Version; der Speicherstatus wird nicht mehr angezeigt. Die installierte App hat ihren eigenen Speicher, getrennt von Safari.

## Datenschicht im Browser

- `src/daten/datenbank.ts`: Aufbau der IndexedDB-Datenbank mit Dexie nach [ADR 0006](decisions/0006-datenmodell.md) – Tabellen `konten`, `positionen`, `kontostaende`, `depotstaende`, `investitionen`, `einstellungen`, `meta`. Monate als `JJJJ-MM`, Wert-Zeilen mit der ID „Monat|Konto“ bzw. „Monat|Position“.
- `src/daten/datenschicht.ts`: dieselben Befehle wie die frühere Server-Verbindung (`getState`, `createKonto`, `updateEntry`, …) mit den Regeln des früheren Servers; dazu `richteEin` (Beispieldaten beim allerersten Start), `importState` (Sicherung im bisherigen Format) und `letzteAenderung`. Nach außen bleibt das bisherige Format (ein Eintrag je Monat, „Jun 26“).
- Löschen setzt eine Löschmarke (`deletedAt`), statt Zeilen zu entfernen; ein Import ersetzt dagegen alles vollständig.
- `src/daten/api.ts`: Anschluss für die Oberfläche mit denselben Befehlen wie früher die Server-Verbindung. Richtet beim ersten Aufruf die Beispieldaten ein, speichert den Export als Datei (`vermoegen-backup-JJJJ-MM-TT.json`) und liest Sicherungen ein: erst prüfen (`pruefeSicherung`, mit Vorschau), dann nach Bestätigung einlesen (`importiereSicherung`).
- `src/daten/dateiAusgabe.ts`: gibt die Sicherung ab – am iPhone und iPad über das Teilen-Menü, sonst als Download.
- `src/daten/backup.ts`: Backup-Format nach [ADR 0005](decisions/0005-json-backup.md) – Kopf `{ app: "vermora", formatVersion: 1, exportedAt, geraet, data }`, darunter die Daten im bisherigen Format. Gelesen werden auch Dateien ohne Kopf (bisheriges Format). Abgelehnt werden unlesbare Dateien, fremde Apps, neuere Formatversionen, kaputte Listen, unlesbare und doppelte Monate – schon vor der Vorschau, mit denselben Regeln wie der Import. Das Gerät wird nur grob erkannt (Mac, iPhone, iPad).
- Warnung vor dem Import (`importWarnung`): Die App vergleicht die letzte Änderung auf dem Gerät mit dem Stand der Datei (Exportzeitpunkt, bei alten Dateien die letzte Monatsänderung). Ist das Gerät neuer oder hat die Datei keinen Zeitpunkt, warnt die Vorschau und bietet an, den aktuellen Stand vorher zu sichern. Ohne eigene Änderungen (frisch eingerichtet) gibt es keine Warnung. Ein Import merkt sich den Stand der Datei als letzte Änderung, damit dieselbe Datei danach nicht erneut warnt.
- Getrennte Datenbanken: `vermora-dev` für `npm run dev`, `vermora` für die fertig gebaute App. Testdaten landen so nie im Speicher der echten App.
- Tests: `tests/datenschicht.test.js` mit `fake-indexeddb` (nachgebauter Browser-Speicher) und erfundenen Daten.

Bewusste Abweichungen vom alten Server:
- Neue Konten und Positionen bekommen eine zufällige ID statt einer aus dem Namen abgeleiteten; importierte IDs bleiben.
- Ein Monat ohne einen einzigen Wert existiert nicht mehr als leere Hülle.
- Eine Position ohne Anteile, Kurs und Investition wird nicht gespeichert (die Masken entfernen solche Angaben ohnehin).
- Die Werte eines Monats stehen in der Reihenfolge der Konten bzw. Positionen in der Verwaltung, nicht in der Reihenfolge des Speicherns.
- Beispieldaten nur beim allerersten Start und ohne Banknamen; der alte Server legte sie bei jedem Start ohne Konten neu an.
- Ein Monat, der in einer Sicherung doppelt vorkommt, oder ein unlesbarer Monat bricht den Import ab; die bisherigen Daten bleiben dann unverändert.

## Ziel

```
Quellcode (GitHub, ohne Daten)
   │ Push auf main
   ▼
GitHub Actions:  prüfen → testen → bauen
   ▼
GitHub Pages (eigene Adresse, HTTPS)
   │ einmal laden, danach offline
   ▼
┌─ iPhone (Home-Bildschirm) ─┐     ┌─ Mac (Dock-Web-App) ─┐
│ React-Oberfläche           │     │ React-Oberfläche     │
│ Datenschicht → IndexedDB   │     │ Datenschicht → IDB   │
└──────────┬─────────────────┘     └──────────┬───────────┘
           └──── manuelles JSON-Backup ───────┘
Später: eigener Server liefert die App aus und synchronisiert
```

| Baustein | Entscheidung |
|---|---|
| Auslieferung | GitHub Pages in eigener Organisation ([ADR 0001](decisions/0001-github-pages-eigene-organisation.md)) |
| Oberfläche | React behalten ([ADR 0002](decisions/0002-react-behalten.md)) |
| Sprache | TypeScript im strengen Modus ([ADR 0003](decisions/0003-typescript-streng.md)) |
| Datenhaltung | IndexedDB mit Dexie ([ADR 0004](decisions/0004-indexeddb-mit-dexie.md)) |
| Sicherung | JSON-Backup per Datei ([ADR 0005](decisions/0005-json-backup.md)) |
| Datenmodell | Eine Zeile je Wert, UUIDs, Zeitstempel ([ADR 0006](decisions/0006-datenmodell.md)) |
| Schutzregel | Content-Security-Policy als Meta-Tag, nur eigene Adresse ([ADR 0007](decisions/0007-schutzregel-csp.md)) |
| Installation | Manifest und Service Worker mit vite-plugin-pwa, Updates nur auf Tippen ([ADR 0008](decisions/0008-installierbar-offline.md)) |
| Layout | Design-Tokens, eine Breiten-Grenze, nichts nur per Maus ([ADR 0009](decisions/0009-layout-grundsaetze.md)) |
| Offline und Installation | Web-App-Manifest und Service Worker (Phase 6) |

## Später: eigener Server

Gemeinsame Hardware mit einer anderen App, Zugriff nur über Tailscale, echte Synchronisation zwischen Mac und iPhone. Die Trennung beider Apps (eigene Ports, Benutzerkonten oder Container, Zugriffsregeln) wird vor dem Einrichten eigens geplant. Konkrete Infrastruktur-Details gehören nicht in dieses Repo.
