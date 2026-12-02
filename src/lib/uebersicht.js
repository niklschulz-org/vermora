import { round, depotWert, kontenGesamt, gesamtWert, jahrVon } from "./berechnungen.js";
import { hatKontenWerte, verlaesslicheMonate } from "./monatsauswahl.js";

// Rechnungen der Übersicht (aus UebersichtTab.jsx ausgelagert, Verhalten unverändert).

// Wählt aus den vorhandenen Monaten eine gleichmäßig verteilte Teilmenge für die X-Achsen-Beschriftung
// aus (fester Schritt statt Recharts' Breiten-Heuristik, die ungleiche Lücken erzeugen kann). Die Position
// des letzten gezeigten Monats ergibt sich frei aus dem Schrittabstand. Der chronologisch letzte Monat
// bekommt nie eine eigene Beschriftung — dort ist am rechten Rand (schmaler Rand für ein breites Diagramm)
// nicht genug Platz, um sie vollständig darzustellen, sie würde also abgeschnitten.
export function berechneAchsenTicks(monate, maxTicks = 12) {
  const ohneLetzten = monate.slice(0, -1);
  if (ohneLetzten.length <= maxTicks) return ohneLetzten;
  const step = Math.ceil(ohneLetzten.length / maxTicks);
  const ticks = [];
  for (let i = 0; i < ohneLetzten.length; i += step) ticks.push(ohneLetzten[i]);
  return ticks;
}

// IDs aller Konten, die in irgendeinem Monat einen Eintrag haben (auch null).
export const genutzteKontoIds = (entries, konten) =>
  konten.filter((k) => entries.some((e) => e.konten[k.id] !== undefined)).map((k) => k.id);

// Eine Serie soll im Chart nur dort als Linie/Fläche erscheinen, wo es tatsächlich einen Wert
// ungleich 0 gibt — nicht davor (z. B. bevor ein Konto eröffnet wurde), nicht danach (z. B.
// geschlossenes Konto) und nicht in längeren zwischenzeitlichen Nullphasen. Ein einzelner Nullmonat
// direkt angrenzend an eine aktive Phase bleibt aber als echter Punkt erhalten (Linie „berührt" 0 und
// setzt danach fort), statt als Lücke zu verschwinden — nur Nullmonate ohne Nachbarwert ungleich 0
// werden zur Lücke (null). Verändert die Zeilen direkt.
export function nulleIsolierteNullphasen(zeilen, id) {
  const werte = zeilen.map((row) => row[id]);
  zeilen.forEach((row, i) => {
    if (werte[i] !== 0) return;
    const vorNichtNull = i > 0 && werte[i - 1] !== 0;
    const nachNichtNull = i < werte.length - 1 && werte[i + 1] !== 0;
    if (!vorNichtNull && !nachNichtNull) row[id] = null;
  });
}

// Ein Monat ohne Konten-Daten UND ohne echten Depot-Bestand (z. B. nur eine Investition ohne
// Anteile/Kurs) ist kein verlässlicher Chart-Datenpunkt — er würde Depot/Gesamt fälschlich auf 0
// einbrechen lassen. Solche Monate bleiben in der Monatsübersicht sichtbar, fließen aber nicht in
// Charts/Kennzahlen ein.
export function uebersichtsDaten(entries, konten) {
  const kontoIdsUsed = genutzteKontoIds(entries, konten);
  const chartEntries = verlaesslicheMonate(entries);
  const fullData = chartEntries.map((e) => {
    const row = {
      monat: e.monat,
      Depot: round(depotWert(e), 2),
      Konten: round(kontenGesamt(e), 2),
      Gesamt: round(gesamtWert(e), 2),
    };
    kontoIdsUsed.forEach((id) => { row[id] = e.konten[id] ?? 0; });
    return row;
  });
  kontoIdsUsed.forEach((id) => nulleIsolierteNullphasen(fullData, id));
  nulleIsolierteNullphasen(fullData, "Depot");
  nulleIsolierteNullphasen(fullData, "Konten");
  return { kontoIdsUsed, chartEntries, fullData };
}

// Das Gesamtvermögen bezieht sich bewusst nur auf den letzten Monat mit Konten-Daten, nicht
// auf den chronologisch letzten sichtbaren Monat: Wird z. B. Anfang des Monats schon ein
// ETF-Kauf als Investition erfasst, bevor die eigentliche Abrechnung (inkl. Konten-Salden)
// gemacht wurde, entsteht dafür schon ein Eintrag — der aber noch keinen verlässlichen
// Gesamtstand darstellt. Ohne diesen Filter würde die Kopfzahl fälschlich auf diesen
// unfertigen Zwischenstand springen (im Extremfall auf 0 €, wenn noch keine anderen Werte
// für den Monat erfasst sind). Liefert null, wenn es noch keinen solchen Monat gibt.
export function kopfzahlMonate(entries, chartEntries, fullData) {
  const vollstaendige = fullData.filter((_, i) => hatKontenWerte(chartEntries[i]));
  if (vollstaendige.length === 0) return null;
  const last = vollstaendige[vollstaendige.length - 1];
  const prev = vollstaendige[vollstaendige.length - 2] || last;
  const neuesterMonat = entries[entries.length - 1].monat;
  return { last, prev, neuesterMonat, unfertigerMonatVorhanden: neuesterMonat !== last.monat };
}

// Zeitraum-Auswahl für das Diagramm: letzte 12 Monate, laufendes Jahr (des Kopfzahl-Monats) oder alles.
export function zeitraumDaten(fullData, zeitraum, last) {
  if (zeitraum === "1J") return fullData.slice(-12);
  if (zeitraum === "YTD") return fullData.filter((d) => jahrVon(d.monat) === jahrVon(last.monat));
  return fullData;
}

// Anteil in Prozent am Gesamtvermögen (Kacheln „Liquidität“/„Depot“); bei Gesamt 0: 0.
export const anteilAmGesamt = (teil, gesamt) => (gesamt ? (teil / gesamt) * 100 : 0);
