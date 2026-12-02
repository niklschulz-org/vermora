// Veränderung gegenüber dem Vormonat (in Übersicht, Konten- und Depot-Tab gleich berechnet).
// Ohne Vormonatswert (0) wird die prozentuale Veränderung als 0 angezeigt.
export function vergleichMitVormonat(aktuell, vorher) {
  const delta = aktuell - vorher;
  const deltaPct = vorher ? (delta / vorher) * 100 : 0;
  return { delta, deltaPct, isUp: delta >= 0 };
}
