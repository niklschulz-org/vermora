import { kontenGesamt } from "./berechnungen.ts";
import { kontenMonate } from "./monatsauswahl.ts";
import { monatSortKey } from "./monat.ts";
import { vergleichMitVormonat, type Vergleich } from "./vergleich.ts";
import type { Eintrag, Kontostand } from "./typen.ts";

export interface KontenKennzahlen extends Vergleich {
  last: Eintrag;
  prevEntry: Eintrag;
  gesamt: number;
  prevGesamt: number;
}

// Kennzahlen des Konten-Tabs (aus KontenTab.tsx ausgelagert, Verhalten unverändert).
// Headline/Kennzahlen beziehen sich nur auf Monate mit tatsächlichen Konto-Werten.
// Liefert null, wenn es noch keinen solchen Monat gibt.
export function kontenKennzahlen(entries: readonly Eintrag[]): KontenKennzahlen | null {
  const kontenHistorie = kontenMonate(entries);
  const last = kontenHistorie[kontenHistorie.length - 1];
  if (!last) return null;
  const prevEntry = kontenHistorie[kontenHistorie.length - 2] || last;
  const gesamt = kontenGesamt(last);
  const prevGesamt = kontenGesamt(prevEntry);
  return { last, prevEntry, gesamt, prevGesamt, ...vergleichMitVormonat(gesamt, prevGesamt) };
}

// Letzter bekannter Kontostand vor dem Zielmonat (aus CsvImportKonto.tsx ausgelagert). Grundlage
// für den CSV-Abgleich: alter Stand + Umsätze des Monats. Ohne früheren Eintrag: 0. War der letzte
// frühere Wert ausdrücklich leer gelassen, kommt null zurück – der Abgleich rechnet dann nicht.
export function bisherigerKontostand(entries: readonly Eintrag[], kontoId: string, zielMonat: string): Kontostand {
  const zielKey = monatSortKey(zielMonat);
  let bestKey = -Infinity;
  let wert: Kontostand = 0;
  for (const e of entries) {
    const key = monatSortKey(e.monat);
    const stand = e.konten ? e.konten[kontoId] : undefined;
    if (key < zielKey && key > bestKey && stand !== undefined) {
      bestKey = key;
      wert = stand;
    }
  }
  return wert;
}

// Neuer Kontostand beim CSV-Abgleich: letzter bekannter Stand + Umsätze des Monats. Ohne bekannten
// Vormonatsstand (`null`) wird nicht gerechnet.
export const kontostandNachUmsaetzen = (bisher: Kontostand, saldo: number): number | null =>
  bisher === null ? null : bisher + saldo;
