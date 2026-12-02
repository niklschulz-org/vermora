export const fmtEUR = (n) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

export const fmtEURFull = (n) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(n);

// Unterscheidet "kein Wert erfasst" (undefined/null -> Strich) von einem echten, expliziten
// 0-Wert (-> "0,00 €") — ein truthy-Check (n ? ... : "–") würde beides gleich behandeln, weil 0
// falsy ist.
export const fmtOrDash = (n) => (n === undefined || n === null ? "–" : fmtEURFull(n));

export const fmtAnteileGanz = (n) =>
  new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 }).format(Math.round(n));

export const fmtPct = (n) => n.toFixed(1).replace(".", ",") + " %";

export const fmtZeitpunkt = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  return d.toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export const fmtDatumLang = (date) =>
  date.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
