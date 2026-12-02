// Eingaben des Rebalancing-Rechners (aus RebalancingModal.jsx ausgelagert, Verhalten unverändert).

// Anders als parseNum (eingabeHelpers.js) versteht diese Funktion Tausenderpunkte ("2.500,50"),
// und ungültige Eingaben ergeben 0 statt NaN.
export function parseBetrag(str) {
  const bereinigt = str.replace(/\./g, "").replace(",", ".").trim();
  const n = Number(bereinigt);
  return Number.isFinite(n) ? n : 0;
}

export function formatKursInput(n) {
  return n.toFixed(2).replace(".", ",");
}

// Ein leeres oder ungültiges Kursfeld fällt auf den zuletzt hinterlegten DB-Kurs zurück, statt die
// Position (bei Kurs 0) aus der Berechnung verschwinden zu lassen.
export function effektiverKurs(overrideStr, fallbackKurs) {
  const n = overrideStr === undefined ? NaN : parseBetrag(overrideStr);
  return n > 0 ? n : fallbackKurs;
}

export const hatZielAnteil = (p) => p.zielAnteil !== null && p.zielAnteil > 0;

// Positionen mit Zielanteil bekommen den (ggf. überschriebenen) Kurs und den daraus folgenden Wert.
export function positionenMitEingabeKurs(positionen, kursStr) {
  return positionen.map((p) => {
    if (!hatZielAnteil(p)) return p;
    const kurs = effektiverKurs(kursStr[p.id], p.kurs);
    return { ...p, kurs, wert: p.anteile * kurs };
  });
}
