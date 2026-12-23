import { round, depotWert, hatDepotWert, kontenGesamt, gesamtWert, jahrVon } from "./berechnungen.ts";
import { hatKontenWerte, verlaesslicheMonate } from "./monatsauswahl.ts";
import type { Eintrag, Konto } from "./typen.ts";

/** Eine Zeile der Diagrammdaten; zusätzlich ein Feld je genutztem Konto (Konto-ID). `null` = Lücke im Diagramm. */
export interface ChartZeile {
  monat: string;
  Depot: number | null;
  Konten: number | null;
  Gesamt: number;
  [kontoId: string]: string | number | null;
}

// Rechnungen der Übersicht (aus UebersichtTab.tsx ausgelagert, Verhalten unverändert).

// Wählt aus den vorhandenen Monaten die Beschriftungen der X-Achse aus: höchstens `maxTicks`, immer der
// erste und der letzte Monat, dazwischen gleichmäßig nach Position verteilt – so bleibt rechts keine
// Lücke. Wenn möglich wird eine Anzahl gewählt, bei der alle Abstände exakt gleich sind (ganze
// Monatsschritte); geht das nicht ohne deutlich weniger Beschriftungen, sind die Abstände auf einen
// Monat genau. Passen alle Monate hin, erscheinen alle.
export function berechneAchsenTicks<T>(monate: readonly T[], maxTicks = 12): T[] {
  const n = monate.length;
  const maxK = Math.max(2, maxTicks);
  if (n <= maxK) return [...monate];
  const kMin = Math.max(2, Math.ceil(maxK * 0.6));
  let k = maxK;
  for (let kandidat = maxK; kandidat >= kMin; kandidat--) {
    if ((n - 1) % (kandidat - 1) === 0) { k = kandidat; break; }
  }
  const stellen = Array.from({ length: k }, (_, j) => Math.round((j * (n - 1)) / (k - 1)));
  return monate.filter((_, i) => stellen.includes(i));
}

// IDs aller Konten, die in irgendeinem Monat einen Eintrag haben (auch null).
export const genutzteKontoIds = (entries: readonly Eintrag[], konten: readonly Konto[]): string[] =>
  konten.filter((k) => entries.some((e) => e.konten[k.id] !== undefined)).map((k) => k.id);

// Eine Serie soll im Chart nur dort als Linie/Fläche erscheinen, wo es tatsächlich einen Wert
// ungleich 0 gibt — nicht davor (z. B. bevor ein Konto eröffnet wurde), nicht danach (z. B.
// geschlossenes Konto) und nicht in längeren zwischenzeitlichen Nullphasen. Ein einzelner Nullmonat
// direkt angrenzend an eine aktive Phase bleibt aber als echter Punkt erhalten (Linie „berührt" 0 und
// setzt danach fort), statt als Lücke zu verschwinden — nur Nullmonate ohne Nachbarwert ungleich 0
// werden zur Lücke (null). Verändert die Zeilen direkt.
export function nulleIsolierteNullphasen(zeilen: ChartZeile[], id: string): void {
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
export interface UebersichtsDaten {
  kontoIdsUsed: string[];
  chartEntries: Eintrag[];
  fullData: ChartZeile[];
}

export function uebersichtsDaten(entries: readonly Eintrag[], konten: readonly Konto[]): UebersichtsDaten {
  const kontoIdsUsed = genutzteKontoIds(entries, konten);
  const chartEntries = verlaesslicheMonate(entries);
  const fullData = chartEntries.map((e) => {
    const row: ChartZeile = {
      monat: e.monat,
      // Ohne erfassten Depotwert bleibt im Diagramm eine Lücke statt einer 0 (ADR 0017).
      Depot: hatDepotWert(e) ? round(depotWert(e), 2) : null,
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
export interface KopfzahlMonate {
  last: ChartZeile;
  prev: ChartZeile;
  neuesterMonat: string;
  unfertigerMonatVorhanden: boolean;
}

export function kopfzahlMonate(
  entries: readonly Eintrag[],
  chartEntries: readonly Eintrag[],
  fullData: readonly ChartZeile[],
): KopfzahlMonate | null {
  // fullData und chartEntries sind gleich lang (Zeile i gehört zu Monat i).
  const vollstaendige = fullData.filter((_, i) => {
    const e = chartEntries[i];
    return e !== undefined && hatKontenWerte(e);
  });
  const last = vollstaendige[vollstaendige.length - 1];
  const neuester = entries[entries.length - 1];
  if (!last || !neuester) return null;
  const prev = vollstaendige[vollstaendige.length - 2] || last;
  const neuesterMonat = neuester.monat;
  return { last, prev, neuesterMonat, unfertigerMonatVorhanden: neuesterMonat !== last.monat };
}

// Zeitraum-Auswahl für das Diagramm: letzte 12 Monate, laufendes Jahr (des Kopfzahl-Monats) oder alles.
export function zeitraumDaten(fullData: ChartZeile[], zeitraum: string, last: { monat: string }): ChartZeile[] {
  if (zeitraum === "1J") return fullData.slice(-12);
  if (zeitraum === "YTD") return fullData.filter((d) => jahrVon(d.monat) === jahrVon(last.monat));
  return fullData;
}

// Anteil in Prozent am Gesamtvermögen (Kacheln „Liquidität“/„Depot“); bei Gesamt 0: 0.
export const anteilAmGesamt = (teil: number, gesamt: number): number => (gesamt ? (teil / gesamt) * 100 : 0);

/**
 * Lage der Hilfslinien an der Wertachse: immer in glatten Schritten (1, 2 oder 5 mal eine
 * Zehnerstelle), mindestens 1.000, höchstens etwa fünf Abstände. Die Null ist dabei, negative Werte werden mit abgedeckt.
 * Bei gestapelten Flächen zählt jede Zwischensumme, weil jede als Linie gezeichnet wird.
 */
export function berechneWertTicks(daten: ChartZeile[], felder: string[], gestapelt = false): number[] {
  let unten = 0;
  let oben = 0;
  for (const zeile of daten) {
    let summe = 0;
    for (const feld of felder) {
      const wert = zeile[feld];
      if (typeof wert !== "number") continue;
      summe = gestapelt ? summe + wert : wert;
      unten = Math.min(unten, summe);
      oben = Math.max(oben, summe);
    }
  }
  // Unter 1.000 wird nicht geteilt: „1T“ ist die kleinste Beschriftung.
  const roh = Math.max(1000, (oben - unten) / 5);
  const stelle = 10 ** Math.floor(Math.log10(roh));
  const faktor = [1, 2, 5].find((n) => roh <= n * stelle) ?? 10;
  const schritt = faktor * stelle;
  const erster = Math.floor(unten / schritt);
  const letzter = Math.max(Math.ceil(oben / schritt), erster + 1);
  return Array.from({ length: letzter - erster + 1 }, (_, i) => (erster + i) * schritt);
}
