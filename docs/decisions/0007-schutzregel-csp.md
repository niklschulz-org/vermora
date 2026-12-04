# 0007 – Schutzregel (Content-Security-Policy) als Meta-Tag

**Status:** Gültig (umgesetzt)

## Kontext

Die App liest im Browser die Vermögensdaten. Gelangt fremder Code hinein, etwa über ein manipuliertes Update eines Bausteins, könnte er die Daten an einen fremden Server schicken. Eine Content-Security-Policy lässt den Browser selbst durchsetzen, was die Seite laden und wohin sie Daten senden darf. GitHub Pages erlaubt keine eigenen HTTP-Kopfzeilen.

## Entscheidung

- Die Regel steht als `<meta http-equiv="Content-Security-Policy">` in der Startseite und wird nur beim Bauen eingefügt (`vite.config.js`, Konstante `SCHUTZREGEL`). `npm run dev` braucht für das Neuladen eingebetteten Code und bleibt ohne Regel.
- Grundsatz „alles verboten, was nicht erlaubt ist“: `default-src 'none'`, dazu nur `'self'` für Skripte, Gestaltung, Bilder, Schrift, Verbindungen, Manifest und Worker; `base-uri 'none'`, `form-action 'none'`.
- Keine Ausnahmen für eingebetteten Code: kein `'unsafe-inline'`, kein `'unsafe-eval'`. Die Diagramme setzen Stile über die Programmierschnittstelle des Browsers; das erlaubt die Regel auch ohne Ausnahme.
- Zusätzlich `<meta name="referrer" content="no-referrer">`.
- Tests (`tests/schutzregel.test.js`) halten fest, dass nur `'self'` und `'none'` vorkommen.

## Konsequenzen

- Neue Quellen (z. B. eine Schrift oder Kursdaten von einem fremden Server) funktionieren erst, wenn die Regel bewusst erweitert wird – mit neuer oder geänderter Entscheidungsnotiz.
- Was ein Meta-Tag nicht kann: das Einbetten der Seite in fremde Rahmen verbieten (`frame-ancestors`) und Verstöße melden. Das Einbetten ist unkritisch, weil Safari eingebetteten Seiten einen eigenen, leeren Speicher gibt.
- Ein späterer eigener Server (Phase 9) sollte die Regel als echte Kopfzeile senden, dann mit `frame-ancestors 'none'`.
