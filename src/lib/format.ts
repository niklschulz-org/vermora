import { istUnveraendert } from "./vergleich.ts";

export const fmtEUR = (n: number): string =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

export const fmtEURFull = (n: number): string =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(n);

/** Veränderung in Euro mit Vorzeichen; auf den Cent null ohne Vorzeichen. */
export const fmtVeraenderung = (n: number): string =>
  istUnveraendert(n) ? fmtEURFull(0) : `${n > 0 ? "+" : ""}${fmtEURFull(n)}`;

// Unterscheidet "kein Wert erfasst" (undefined/null -> Strich) von einem echten, expliziten
// 0-Wert (-> "0,00 €") — ein truthy-Check (n ? ... : "–") würde beides gleich behandeln, weil 0
// falsy ist.
export const fmtOrDash = (n: number | null | undefined): string => (n === undefined || n === null ? "–" : fmtEURFull(n));

export const fmtAnteileGanz = (n: number): string =>
  new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 }).format(Math.round(n));

export const fmtPct = (n: number): string =>
  new Intl.NumberFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n) + " %";

export const fmtZeitpunkt = (iso: string | null | undefined): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  return d.toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export const fmtDatumLang = (date: Date): string =>
  date.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });

/** Beschriftung der Wertachse: Tausender als „T“, Null leer. Die Hilfslinien liegen auf ganzen Tausendern. */
export const fmtAchse = (n: number): string =>
  n === 0 ? "" : `${n / 1000}T`;
