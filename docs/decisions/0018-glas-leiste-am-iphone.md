# 0018 – iPhone: schwebende Glas-Leiste statt Sidebar

**Status:** Gültig

## Kontext

Unter 768 px ersetzt eine Leiste am unteren Rand die Sidebar (Plan 7.8, [ADR 0009](0009-layout-grundsaetze.md)). Zur Wahl standen eine feste Leiste und eine schwebende Glas-Leiste wie in einer anderen App der Nutzerperson; beide lagen als Entwurf vor.

## Entscheidung

- **Schwebende, halbtransparente Leiste** (Entscheidung 27.12.2026), hell, mit den Reitern Übersicht, Konten, Depot, Mehr. Ein Zeiger hinter dem aktiven Reiter streckt sich beim Wechsel kurz (reines CSS; bei „Bewegung reduzieren“ ohne Animation).
- **„Mehr“** ist eine eigene Seite (`#mehr`) mit Rebalancing, Exportieren, Importieren und Einstellungen. Ohne sie wäre am iPhone ohne Sidebar nichts davon erreichbar.
- **„+“** oben rechts auf Übersicht, Konten und Depot öffnet dasselbe Menü wie „Neuer Eintrag“ in der Sidebar.
- **Safe-Areas:** `viewport-fit=cover`; Inhalt, Leiste und Fenster halten den Abstand zu Kamera-Aussparung und Home-Balken selbst ein.

## Konsequenzen

- Die Regeln für das iPhone-Gerüst stehen in `src/styles/iphone.css`, die Glas-Farben als Tokens in `tokens.css`.
- Die Zahl der Reiter (vier) steht auch im CSS des Zeigers; bei einem weiteren Reiter beides anpassen.
- Wirkung des Glases und die Safe-Areas lassen sich nur am echten iPhone beurteilen.
