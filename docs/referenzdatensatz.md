# Referenzdatensatz

Ein **erfundener** Datensatz über 12 Monate (Sep 2025 bis Aug 2026) mit allen Sonderfällen. Die Sollwerte wurden **unabhängig von der App** aus den Rohdaten gerechnet (mit Brüchen, also ohne Rundungsfehler) und stehen in `tests/referenzdatensatz.test.js`. Weicht die App ab, wird der Test rot. Er gehört zum [Testkonzept](testkonzept.md), Schritt T1. Die Daten stehen in `tests/referenzdaten.js`.

Konten: Girokonto, Tagesgeld, Altkonto (inaktiv). Positionen: ETF Welt, ETF Schwellenländer.

## Daten und was sie prüfen

| Monat | Girokonto | Tagesgeld | Altkonto | ETF Welt (Anteile × Kurs, Investition) | ETF Schwellen (Anteile × Kurs, Investition) | Sonderfall |
|---|---|---|---|---|---|---|
| Sep 25 | 1000 | 5000 | 200 | nur Investition 1000 | – | Kauf **vor** dem ersten Bestand |
| Okt 25 | 1200 | 5000 | **0** | 10 × 100 | – | Konto mit 0 |
| Nov 25 | 900,50 | 5000 | **kein Wert** | 10 × 104,50 | nur Investition 500 | Konto ohne Wert; **Position nur mit Investition neben einem Stand: unvollständig, zählt nicht** (ADR 0016) |
| Dez 25 | 1500,25 | 5500 | (kein Eintrag) | 12 × 105,37, Investition 210 | 8 × 62,50 | Cent-Kurs |
| Jan 26 | **−50** | 6000 | – | 12 × 110 | 8 × 60 | Jahreswechsel, negativer Kontostand |
| Feb 26 | 300 | 6000 | – | – | – | Monat nur mit Konten (Depot leer) |
| Mär 26 | – | – | – | nur Investition 300 | – | Monat nur mit Investition |
| Apr 26 | 800 | 6000 | – | 14 × 112 | 8 × 61 | |
| Mai 26 | 1300 | 6000 | – | 10 × 115, Investition **−460** | 8 × 63 | Verkauf (negative Investition) |
| Jun 26 | 1400 | 6000 | – | 10 × **kein Kurs** | 8 × 64 | **Unvollständiges Depot**: zählt nicht (ADR 0015) |
| Jul 26 | 1500 | 6100 | – | 10 × 118 | 8 × 64 | |
| Aug 26 | 1600 | 6100 | – | 10 × 120 | **leer**, nur Investition 40 | Neuester Monat mit leerer Position: **unvollständig**, die Investition zählt sofort (ADR 0016) |

## Rechenweg der wichtigsten Sollwerte

- **Jul 26:** Depot = 10 × 118 + 8 × 64 = 1180 + 512 = **1692**. Konten = 1500 + 6100 = 7600. Gesamt = **9292**.
- **Vergleich:** Vormonat ist **Mai 26** (Jun 26 und Aug 26 zählen nicht). Mai: Depot 10 × 115 + 8 × 63 = 1654, Konten 7300, Gesamt 8954. Veränderung 9292 − 8954 = **338** (3,77 %).
- **Dez 25:** Depot = 12 × 105,37 + 8 × 62,50 = 1264,44 + 500 = 1764,44.
- **Kapitaleinsatz** (alle Investitionen, auch vor dem ersten Bestand und aus unvollständigen Monaten): Welt 1000 + 210 + 300 − 460 = **1050**, Schwellen 500 + 40 (Aug 26) = **540**, zusammen **1590**.
- **Kursgewinn = Wert − Kapitaleinsatz ohne ausstehende Investition:** Welt 1180 − 1050 = **130**, Schwellen 512 − 500 = **12** (die 40 aus Aug 26 werden erst mit dem nächsten vollständigen Monat nachgeholt), zusammen **142**. Rendite = 142 / 1590 = **8,93 %**. Probe: Wert 1692 = Einsatz 1590 + Gewinn 142 − ausstehend 40.
- **Depot-Vormonat (Mai 26):** 1654, Veränderung 1692 − 1654 = 38 (2,30 %).
- **Konten:** Aug 7700, Vormonat Jul 7600 (die Konten zählen auch in Monaten, in denen nur das Depot unvollständig ist), Veränderung 100 (1,32 %).
- **Unfertiger Monat:** Neuester Monat ist Aug 26, der Stand im Kopf bleibt aber bei Jul 26 mit Hinweis.
- **Diagramm:** Konten mit 0 oder ohne Wert erscheinen nur als Linie, wenn der Vor- oder Folgemonat einen Wert hat (Altkonto: Sep 200, Okt 0, danach Lücke).

## Regeln für diesen Datensatz

- Nur erfundene Werte, nie Auszüge aus echten Daten.
- Die Sollwerte nie aus der App übernehmen. Ändert sich eine Rechenregel bewusst, werden die Sollwerte von Hand neu gerechnet und die Änderung mit dem Nutzer abgestimmt (siehe [Testkonzept](testkonzept.md)).
- Kommt ein neuer Sonderfall dazu, kommt er als weiterer Monat in den Datensatz, mit Handrechnung hier.
