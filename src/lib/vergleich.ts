// Veränderung gegenüber dem Vormonat (in Übersicht, Konten- und Depot-Tab gleich berechnet).
// Ohne Vormonatswert (0) wird die prozentuale Veränderung als 0 angezeigt.
export interface Vergleich {
  delta: number;
  deltaPct: number;
  isUp: boolean;
}

export function vergleichMitVormonat(aktuell: number, vorher: number): Vergleich {
  const delta = aktuell - vorher;
  const deltaPct = vorher ? (delta / vorher) * 100 : 0;
  return { delta, deltaPct, isUp: delta >= 0 };
}

/** Auf den Cent gerundet keine Veränderung: wird neutral dargestellt, weder Gewinn noch Verlust. */
export const istUnveraendert = (delta: number): boolean => Math.round(delta * 100) === 0;

/** Klasse für den Ton eines Werts (grundlagen.css): Gewinn grün, Verlust rot, null grau. */
export const tonKlasse = (delta: number): string =>
  istUnveraendert(delta) ? "ton-neutral" : delta > 0 ? "ton-gut" : "ton-schlecht";
