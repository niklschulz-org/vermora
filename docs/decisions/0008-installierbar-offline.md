# 0008 – Installierbar und offline mit vite-plugin-pwa, Updates nur auf Tippen

**Status:** Gültig (umgesetzt; auf iPhone und Mac installiert, offline und mit Update getestet)

## Kontext

Vermora soll auf iPhone und Mac wie eine App laufen: Symbol auf dem Home-Bildschirm bzw. im Dock, eigenes Fenster, Start ohne Internet. Dafür braucht es ein Web-App-Manifest und einen Service Worker, der die Dateien der App auf dem Gerät ablegt. Die Liste dieser Dateien ändert sich mit jedem Bau; eine von Hand gepflegte Liste würde früher oder später veralten. Ein unbemerktes Update mitten in einer Eingabe könnte Eingaben verlieren.

## Entscheidung

- Manifest und Service Worker erzeugt `vite-plugin-pwa` (Workbox) beim Bauen (`vite.config.js`). Die Dateiliste läuft damit automatisch mit. `npm run dev` bleibt ohne Service Worker.
- Vorgehalten werden alle Dateien der App (Programm, Gestaltung, Schrift samt Lizenz, Symbole, Manifest); alte Stände werden aufgeräumt.
- Updates nur auf Nachfrage (`registerType: "prompt"`): Eine neue Version wird im Hintergrund geladen und mit „Neu laden“ angeboten (`src/components/UpdateHinweis.tsx`). Solange ein Dialog offen ist, bleibt der Hinweis verborgen. Beim Zurückholen der App wird nach einer neuen Version gefragt.
- Die App bittet beim Start um dauerhaften Speicher (`src/daten/speicher.ts`) und zeigt auf der Einstellungen-Seite in der Karte „App“ Version, Fensterart und Speicherstatus.
- Kein eingebettetes Registrierungsskript: Die Registrierung steckt im Programmcode, die Schutzregel ([ADR 0007](0007-schutzregel-csp.md)) bleibt unverändert.

## Konsequenzen

- Nach einer Veröffentlichung sehen Geräte die neue Version erst nach „Neu laden“; bis dahin läuft der alte Stand weiter, auch offline.
- Die installierte App hat ihren eigenen Speicher, getrennt von Safari. Der Umzug der echten Daten (Phase 8) geschieht daher in der installierten App.
- Die Titelleiste der Dock-Web-App auf dem Mac zeichnet Safari selbst; Vermora kann nicht darunter zeichnen. Safari färbt sie mit `theme_color` (beim Hinzufügen zum Dock gespeichert, eine neue Farbe braucht eine Neuinstallation), ersetzt sehr helle Farben aber durch sein Standardgrau. Getestet am 2026-12-05: Grün wurde übernommen, Weiß und das Hintergrund-Hellgrau nicht. Die Leiste bleibt daher bewusst systemgrau.
- Ein Datenbank-Umbau in einer neuen Version muss mit Daten aus der alten Version umgehen können (Schema-Stand in `meta`, Tests).
- `vite-plugin-pwa` bringt Bau-Werkzeuge mit (`workbox-build`). Zwei ihrer Hilfspakete (`glob`, `minimatch`) sind per `overrides` in `package.json` auf Versionen ohne bekannte Lücken gehoben.
