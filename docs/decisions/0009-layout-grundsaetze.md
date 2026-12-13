# 0009 – Layout-Grundsätze: Design-Tokens, eine Breiten-Grenze, nichts nur per Maus

**Status:** Teilweise überholt durch ADR 0012 (Tokens liegen jetzt in `src/styles/tokens.css`; Fundament umgesetzt in Plan 7.1, Gerüst in 7.2, Dialoge in 7.6)

## Kontext

Phase 7 baut das Layout um: zuerst der Mac (Sidebar links, Inhalt über die volle Breite), danach das iPhone (Tab-Leiste unten, Blätter von unten). Beide sollen dieselben Bausteine nutzen, nur anders angeordnet. Bisher standen Abstände und Schriftgrößen an rund 340 Stellen einzeln im CSS, mit 14 verschiedenen Schriftgrößen ab 10 px, und es gab nur eine einzelne Breiten-Grenze bei 560 px. Eingabefelder hatten 11,5 bis 14 px Schrift; das iPhone zoomt beim Antippen in Felder unter 16 px hinein.

## Entscheidung

- **Design-Tokens:** Alle Abstände, Schriftgrößen, Rundungen und Schatten stehen als CSS-Variablen in `:root` am Anfang von `src/styles/global.css`. Das übrige CSS und die Inline-Stile verwenden nur diese Werte. Farben bleiben bei `.ledger-root`.
- **Abstände** in festen Stufen von 2 bis 48 px; die Zahl im Namen mal 4 ergibt die Pixel (`--abstand-4` = 16 px).
- **Schriftgrößen** in 6 Stufen (12, 14, 16, 22, 28, 36 px; Entscheidung vom 13.12.2026); nicht kleiner als 12 px, Fließtext und Tabellen 14 px (Entscheidung „etwas größer“ vom 04.12.2026).
- **Schriftstärken** in 3 Stufen (400, 500, 650), als `--gewicht-*` (Entscheidung vom 13.12.2026).
- **Eingabefelder** immer `--schrift-betont` (16 px), auch auf dem Mac.
- **Eine Breiten-Grenze:** unter 768 px gilt „iPhone“, darüber „Mac“. CSS-Variablen wirken in `@media` nicht, deshalb steht dort `(max-width: 767px)`. Kein iPad.
- **Schmales Mac-Fenster:** unter 1100 px zeigt die Sidebar nur Symbole, automatisch und ohne eigenen Knopf (Entscheidung 04.12.2026). Der Name erscheint beim Darüberfahren und beim Ansteuern per Tastatur und bleibt für Vorleseprogramme im Text. In `@media` steht `(max-width: 1099px)`.
- **Eine Menüliste:** Die Hauptseiten stehen in `src/lib/seiten.ts`; daraus entstehen die Sidebar (`src/components/Sidebar.tsx`) und später die Tab-Leiste am iPhone. Die gewählte Seite steht in der Adresse (`#konten`, `#depot`).
- **Dialoge:** ein Baustein für alle (`src/components/Dialog.tsx`) mit festem Kopf und fester Knopfleiste, Escape, Fokus im Dialog; Klick daneben schließt nur Dialoge ohne Eingabe (Entscheidung 04.12.2026). Am iPhone erhält er die Darstellung „Blatt von unten“.
- **Nichts nur per Maus:** Informationen, die heute nur beim Darüberfahren erscheinen, bekommen beim Umbau des jeweiligen Bildschirms auch einen sichtbaren Text; Sortieren durch Ziehen bekommt eine Alternative ohne Ziehen.
- **Diagramme nebeneinander:** Stehen zwei Diagramme in einer Reihe, liegen ihre x-Achsen auf einer Höhe, und Achse bzw. Legende schließt unten an der Karte ab, ohne unnötigen Leerraum. Umgesetzt über ein gemeinsames Zeilenraster der Karten (`.diagramm-karte`, `.diagramm-flaeche` in `src/styles/global.css`); ein Diagramm ohne Kennzahlenzeile wächst in die freie Zeile. Gilt für jede künftige Seite mit zwei Diagrammen.
- Die Diagrammbeschriftung von Recharts ist ein SVG-Attribut, in dem CSS-Variablen nicht wirken; sie steht als Konstante (12 px = `--schrift-klein`) in `src/components/UebersichtTab.tsx`.

## Konsequenzen

- Gestaltung ändert sich künftig an einer Stelle; Dunkelmodus und iPhone-Anpassungen setzen dort an.
- Mit der Umstellung wurden krumme Werte auf die nächste Stufe gerundet (bei Gleichstand nach oben). Die App wirkt dadurch etwas luftiger; Ansichten sind ca. 7–9 % höher.
- Neue Pixelwerte für Abstand, Schrift oder Rundung im CSS sind ein Hinweis, dass ein Token fehlt oder nicht benutzt wurde.
