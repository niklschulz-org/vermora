import { resolveFarbe } from "./farben.js";

export const round = (n, d) => Math.round(n * 10 ** d) / 10 ** d;

export const depotWert = (entry) =>
  Object.values(entry.positionen || {}).reduce((sum, p) => sum + p.anteile * p.kurs, 0);

// Eine Position "hat Bestand" für einen Monat nur, wenn Anteile UND Kurs bekannt sind — nicht schon,
// wenn nur eine Investition eingetragen wurde (die allein ergibt keinen berechenbaren Wert). Wird
// überall dort gebraucht, wo ein Monat als "echter" Depot-Datenpunkt zählen soll (Charts, Karten,
// Stand-Datum) statt als reiner Investitions-Vormerkposten.
export const hatEchtenDepotBestand = (entry) =>
  Object.values(entry.positionen || {}).some((p) => p.anteile != null && p.kurs != null);

export const kontenGesamt = (entry) =>
  Object.values(entry.konten || {}).reduce((sum, v) => sum + (v || 0), 0);

export const gesamtWert = (entry) => depotWert(entry) + kontenGesamt(entry);

export const jahrVon = (monat) => monat.split(" ")[1];

export function depotFarbe() {
  return "var(--gruen)";
}

// Farben werden ausschließlich in der Verwaltung vergeben (kein index-basiertes Auto-Fallback mehr).
export function farbeFuerKonto(konto) {
  return resolveFarbe(konto && konto.farbe);
}

export function farbeFuerPosition(position) {
  return resolveFarbe(position && position.farbe);
}
