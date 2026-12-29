# Referenzdatensatz

Ein **erfundener** Datensatz über 12 Monate (Sep 2025 bis Aug 2026) mit allen Sonderfällen. Die Sollwerte wurden **unabhängig von der App** aus den Rohdaten gerechnet (mit Brüchen, also ohne Rundungsfehler) und stehen in `tests/referenzdatensatz.test.js`. Weicht die App ab, wird der Test rot. Er gehört zum [Testkonzept](testkonzept.md), Schritt T1. Die Daten stehen in `tests/referenzdaten.js`.

Konten: Girokonto, Tagesgeld, Altkonto (inaktiv). Positionen: ETF Welt, ETF Schwellenländer.

## Daten und was sie prüfen

| Monat | Girokonto | Tagesgeld | Altkonto | ETF Welt (Anteile × Kurs, Investition) | ETF Schwellen (Anteile × Kurs, Investition) | Sonderfall |
|---|---|---|---|---|---|---|
| Sep 25 | 1000 | 5000 | 200 | nur Investition 1000 | – | Kauf **vor** dem ersten Bestand |
| Okt 25 | 1200 | 5000 | **0** | 10 × 100 | – | Konto mit 0 |
| Nov 25 | 900,50 | 5000 | **kein Wert** | 10 × 104,50 | nur Investition 500 | Konto ohne Wert; **Position nur mit Investition neben einem Stand**: der Monat zählt mit dem, was da ist (ADR 0023) |
| Dez 25 | 1500,25 | 5500 | (kein Eintrag) | 12 × 105,37, Investition 210 | 8 × 62,50 | Cent-Kurs |
| Jan 26 | **−50** | 6000 | – | 12 × 110 | 8 × 60 | Jahreswechsel, negativer Kontostand |
| Feb 26 | 300 | 6000 | – | – | – | Monat nur mit Konten (Depot leer) |
| Mär 26 | – | – | – | nur Investition 300 | – | Monat nur mit Investition |
| Apr 26 | 800 | 6000 | – | 14 × 112 | 8 × 61 | |
| Mai 26 | 1300 | 6000 | – | 10 × 115, Investition **−460** | 8 × 63 | Verkauf (negative Investition) |
| Jun 26 | 1400 | 6000 | – | 10 × **kein Kurs** | 8 × 64 | **Unvollständiges Depot**: ETF Welt zählt nicht mit (ADR 0023) |
| Jul 26 | 1500 | 6100 | – | 10 × 118 | 8 × 64 | |
| Aug 26 | 1600 | 6100 | – | 10 × 120 | **leer**, nur Investition 40 | Neuester Monat mit leerer Position: ETF Schwellen zählt nicht mit, die Investition zählt sofort (ADR 0023) |

## Rechenweg der wichtigsten Sollwerte

- **Aug 26:** Depot = 10 × 120 = **1200** (Schwellen ohne Stand). Konten = 1600 + 6100 = 7700. Gesamt = **8900**.
- **Vergleich:** Vormonat ist Jul 26: Depot 10 × 118 + 8 × 64 = 1692, Konten 7600, Gesamt 9292. Veränderung 8900 − 9292 = **−392** (−4,22 %).
- **Nov 25 / Jun 26:** Depot 10 × 104,50 = 1045 bzw. 8 × 64 = 512.
- **Dez 25:** Depot = 12 × 105,37 + 8 × 62,50 = 1264,44 + 500 = 1764,44.
- **Kapitaleinsatz** (alle Investitionen, auch vor dem ersten Bestand und aus unvollständigen Monaten): Welt 1000 + 210 + 300 − 460 = **1050**, Schwellen 500 + 40 (Aug 26) = **540**, zusammen **1590**.
- **Kursgewinn = zuletzt bekannter Wert − Kapitaleinsatz bis dahin:** Welt 1200 − 1050 = **150**, Schwellen 512 − 500 = **12** (Jul 26), zusammen **162**. Rendite = 162 / 1590 = **10,19 %**. Weil Schwellen im Aug 26 keinen Stand hat, ist der Depotwert (1200) kleiner als Einsatz + Gewinn (ADR 0023, Folgen).
- **Depot-Vormonat (Jul 26):** 1692, Veränderung 1200 − 1692 = −492 (−29,08 %).
- **Konten:** Aug 7700, Vormonat Jul 7600, Veränderung 100 (1,32 %).
- **Neuester Monat:** Aug 26 gilt, obwohl er nur zum Teil erfasst ist. Nur ein Monat ganz ohne Wert (wie Mär 26) zählt nicht.
- **Diagramm:** Konten mit 0 oder ohne Wert erscheinen nur als Linie, wenn der Vor- oder Folgemonat einen Wert hat (Altkonto: Sep 200, Okt 0, danach Lücke).

## Regeln für diesen Datensatz

- Nur erfundene Werte, nie Auszüge aus echten Daten.
- Die Sollwerte nie aus der App übernehmen. Ändert sich eine Rechenregel bewusst, werden die Sollwerte von Hand neu gerechnet und die Änderung mit dem Nutzer abgestimmt (siehe [Testkonzept](testkonzept.md)).
- Kommt ein neuer Sonderfall dazu, kommt er als weiterer Monat in den Datensatz, mit Handrechnung hier.
