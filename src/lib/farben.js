import { FARB_KEYS, DEFAULT_FARBE, normalizeFarbe } from "../../shared/farbKeys.js";

const FARB_LABELS = {
  rot: "Rot",
  violett: "Violett",
  blau: "Blau",
  gelb: "Gelb",
  gruen: "Grün",
};

export const FARB_OPTIONEN = FARB_KEYS.map((key) => ({ key, css: `var(--${key})`, label: FARB_LABELS[key] }));

export function resolveFarbe(farbe) {
  return `var(--${normalizeFarbe(farbe)})`;
}

export { normalizeFarbe, DEFAULT_FARBE };
