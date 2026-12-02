import { FARB_KEYS, DEFAULT_FARBE, normalizeFarbe, type FarbKey } from "../../shared/farbKeys.ts";

const FARB_LABELS: Record<FarbKey, string> = {
  rot: "Rot",
  violett: "Violett",
  blau: "Blau",
  gelb: "Gelb",
  gruen: "Grün",
};

export const FARB_OPTIONEN = FARB_KEYS.map((key) => ({ key, css: `var(--${key})`, label: FARB_LABELS[key] }));

export function resolveFarbe(farbe: unknown): string {
  return `var(--${normalizeFarbe(farbe)})`;
}

export { normalizeFarbe, DEFAULT_FARBE };
