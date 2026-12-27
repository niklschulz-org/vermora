import { useSyncExternalStore } from "react";

// Dieselbe Breiten-Grenze wie in den Stildateien (docs/design-system.md): unter 768 px gilt iPhone.
const ABFRAGE = "(max-width: 767px)";

const abonniere = (melde: () => void) => {
  const liste = window.matchMedia(ABFRAGE);
  liste.addEventListener("change", melde);
  return () => liste.removeEventListener("change", melde);
};

/** Ist das Fenster so schmal wie ein iPhone? Für Stellen, die dort anders aufgebaut sind (Plan 7.9). */
export default function useIstIPhone(): boolean {
  return useSyncExternalStore(abonniere, () => window.matchMedia(ABFRAGE).matches, () => false);
}
