import type { AktuellePosition } from "./aktuellePositionen.ts";

// Eingaben des Rebalancing-Rechners (aus RebalancingModal.tsx ausgelagert, Verhalten unverändert).

// Versteht wie parseNum (eingabeHelpers.ts) Tausenderpunkte vor dem Komma ("2.500,50"). Anders als
// dort gilt ein Punkt hier immer als Tausenderpunkt ("2.500" -> 2500), und ungültige Eingaben ergeben
// 0 statt NaN.
export function parseBetrag(str: string): number {
  const bereinigt = str.replace(/\./g, "").replace(",", ".").trim();
  const n = Number(bereinigt);
  return Number.isFinite(n) ? n : 0;
}

export function formatKursInput(n: number): string {
  return n.toFixed(2).replace(".", ",");
}

// Ein leeres oder ungültiges Kursfeld fällt auf den zuletzt hinterlegten DB-Kurs zurück, statt die
// Position (bei Kurs 0) aus der Berechnung verschwinden zu lassen.
export function effektiverKurs(overrideStr: string | undefined, fallbackKurs: number | null): number | null {
  const n = overrideStr === undefined ? NaN : parseBetrag(overrideStr);
  return n > 0 ? n : fallbackKurs;
}

export const hatZielAnteil = (p: { zielAnteil: number | null }): boolean => p.zielAnteil !== null && p.zielAnteil > 0;

// Positionen mit Zielanteil bekommen den (ggf. überschriebenen) Kurs und den daraus folgenden Wert.
export function positionenMitEingabeKurs(
  positionen: readonly AktuellePosition[],
  kursStr: Readonly<Record<string, string>>,
): AktuellePosition[] {
  return positionen.map((p) => {
    if (!hatZielAnteil(p)) return p;
    const kurs = effektiverKurs(kursStr[p.id], p.kurs);
    // Wie bisher `anteile * kurs`: fehlende Werte (null) zählen als 0.
    return { ...p, kurs, wert: Number(p.anteile) * Number(kurs) };
  });
}
