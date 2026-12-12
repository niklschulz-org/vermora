# 0011 – Rechenregeln des Rebalancing-Rechners

**Status:** Gültig

## Kontext

Fachliche Tests mit erfundenen Daten haben offen gelassen, worauf sich die Anteile im Rechner beziehen und wie mit Sonderfällen umzugehen ist.

## Entscheidung

- Gerechnet wird nur mit Positionen, die einen Zielanteil haben. Andere zählen weder zum Gesamtwert noch zu den Anteilen.
- „Anteil vorher“ und „Anteil danach“ rechnen mit den Kursen aus den Feldern. Solange ein Kurs fehlt, zeigt „vorher“ den gespeicherten Stand.
- Der Restbetrag zählt nicht zum Depot.
- Gekauft werden nur ganze Anteile. Restgeld darf auch in eine Position fließen, die schon über ihrem Ziel liegt.
- Kein Hinweis, wenn die Zielanteile nicht 100 % ergeben, und keine Warnung bei ungewöhnlichen Kursen.
