# 0003 – TypeScript im strengen Modus von Beginn an

**Status:** Gültig (umgesetzt: Rechenlogik in Phase 2, Oberfläche in Phase 3)

## Kontext

Die App rechnet mit Geldbeträgen; Verwechslungen wie „kein Wert“ gegen „0“ oder Text statt Zahl führen zu stillen Fehlern. TypeScript erkennt solche Fehler vor dem Ausführen. Die Alternative wäre, zunächst bei JavaScript zu bleiben und später umzustellen.

## Entscheidung

TypeScript mit `strict` wird in Phase 1 eingerichtet. Der Code wird schrittweise umgestellt: zuerst die Rechenlogik, nachdem Tests mit erfundenen Daten grün sind, danach die Oberfläche.

## Konsequenzen

- Die Typprüfung ist ein eigener Befehl und Teil des Prüfskripts und jeder Veröffentlichung.
- Während der Umstellung liegen `.js`/`.jsx` und `.ts`/`.tsx` nebeneinander.
- „Kein Wert“ wird im Typ ausdrücklich als `null` (bzw. fehlend) dargestellt, nie als `0`.
