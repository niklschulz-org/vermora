export const FARB_KEYS = ["rot", "violett", "blau", "gelb", "gruen"] as const;

export type FarbKey = (typeof FARB_KEYS)[number];

export const DEFAULT_FARBE: FarbKey = "blau";

const istFarbKey = (farbe: unknown): farbe is FarbKey => FARB_KEYS.some((key) => key === farbe);

export function normalizeFarbe(farbe: unknown): FarbKey {
  return istFarbKey(farbe) ? farbe : DEFAULT_FARBE;
}

/** Farbe des Depots, solange unter „Einstellungen“ keine andere gewählt ist. */
export const DEFAULT_DEPOT_FARBE: FarbKey = "gruen";

export function normalizeDepotFarbe(farbe: unknown): FarbKey {
  return istFarbKey(farbe) ? farbe : DEFAULT_DEPOT_FARBE;
}
