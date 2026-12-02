# 0002 – React behalten

**Status:** Gültig

## Kontext

Die bisherige App ist mit React gebaut (rund 2.300 Zeilen Oberfläche). Eine verwandte App des Projekts nutzt reines JavaScript ohne Framework. Ein Wechsel wäre möglich, weil die Rechenlogik unabhängig von der Oberfläche ist.

## Entscheidung

React (mit Vite) bleibt. Der Umbau erfolgt schrittweise auf dem vorhandenen Code.

## Konsequenzen

- Oberfläche und Diagramme (Recharts) müssen nicht neu geschrieben werden; das Risiko von Rechenfehlern beim Umbau sinkt.
- Es gibt einen Build-Schritt (Vite); ausgeliefert wird der gebaute Stand.
- Bedienmuster der verwandten App (Tab-Leiste unten, Blätter von unten) werden in React nachgebaut, nicht übernommen.
- Versionssprünge von React und Vite werden getrennt vom Umbau geprüft.
