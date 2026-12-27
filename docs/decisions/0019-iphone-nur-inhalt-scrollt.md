# 0019 – iPhone: nur der Inhalt scrollt, nicht das Dokument

**Status:** Gültig

## Kontext

In der installierten App unter iOS 27 verschwammen Seitenüberschrift und „+“, sobald man scrollte: Der Inhalt lief unter die Statusleiste, wo das System einen Weichzeichner darüberlegt. Im Simulator (iOS 27.3) nachgestellt.

## Entscheidung

Unter 768 px ist die App genau bildschirmhoch (`100dvh`), und nur der Inhaltsbereich scrollt (`src/styles/iphone.css`). Er beginnt unterhalb der Statusleiste. Ein kurzer Farbverlauf ohne Weichzeichner lässt den Inhalt oben weich auslaufen.

Verworfen: zusätzlicher Abstand über den Überschriften; er verhindert das Durchscrollen nicht.

## Konsequenzen

- Beim Seitenwechsel muss der Inhaltsbereich nach oben gesetzt werden, nicht nur das Fenster (`nachOben` in `src/App.tsx`).
- Der Mac scrollt weiter wie bisher.
- In Safari (nicht installiert) klappt die Adressleiste beim Scrollen nicht mehr ein.
