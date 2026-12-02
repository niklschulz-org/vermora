import { kontenGesamt } from "./berechnungen.js";
import { kontenMonate } from "./monatsauswahl.js";
import { monatSortKey } from "../../shared/monat.js";
import { vergleichMitVormonat } from "./vergleich.js";

// Kennzahlen des Konten-Tabs (aus KontenTab.jsx ausgelagert, Verhalten unverändert).
// Headline/Kennzahlen beziehen sich nur auf Monate mit tatsächlichen Konto-Werten.
// Liefert null, wenn es noch keinen solchen Monat gibt.
export function kontenKennzahlen(entries) {
  const kontenHistorie = kontenMonate(entries);
  if (kontenHistorie.length === 0) return null;
  const last = kontenHistorie[kontenHistorie.length - 1];
  const prevEntry = kontenHistorie[kontenHistorie.length - 2] || last;
  const gesamt = kontenGesamt(last);
  const prevGesamt = kontenGesamt(prevEntry);
  return { last, prevEntry, gesamt, prevGesamt, ...vergleichMitVormonat(gesamt, prevGesamt) };
}

// Letzter bekannter Kontostand vor dem Zielmonat (aus CsvImportKonto.jsx ausgelagert). Grundlage
// für den CSV-Abgleich: alter Stand + Umsätze des Monats. Ohne früheren Wert: 0.
export function bisherigerKontostand(entries, kontoId, zielMonat) {
  const zielKey = monatSortKey(zielMonat);
  let bestKey = -Infinity;
  let wert = 0;
  for (const e of entries) {
    const key = monatSortKey(e.monat);
    if (key < zielKey && key > bestKey && e.konten && e.konten[kontoId] !== undefined) {
      bestKey = key;
      wert = e.konten[kontoId];
    }
  }
  return wert;
}
