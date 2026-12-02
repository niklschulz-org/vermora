export const FARB_KEYS = ["rot", "violett", "blau", "gelb", "gruen"];

export const DEFAULT_FARBE = "blau";

export function normalizeFarbe(farbe) {
  return FARB_KEYS.includes(farbe) ? farbe : DEFAULT_FARBE;
}
