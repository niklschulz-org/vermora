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

// Gerechnet wird nur mit dem, was im Feld steht: leer, 0 oder ungültig heißt „kein Kurs“, der
// gespeicherte Kurs springt nicht ein.
export function effektiverKurs(eingabe: string | undefined): number | null {
  const n = parseBetrag(eingabe ?? "");
  return n > 0 ? n : null;
}

// Feld „Verfügbarer Betrag“: nur Ziffern, Tausenderpunkte und höchstens zwei Stellen nach dem Komma.
// Ein Minus lässt sich nicht eingeben, der Betrag ist also immer 0 oder größer.
export const betragEingabeErlaubt = (str: string): boolean => /^\d*(\.\d{0,3})*(,\d{0,2})?$/.test(str);

// Ein einzelner Punkt mit ein oder zwei Stellen dahinter ist als Komma gemeint ("12.50"), sonst gilt
// der Punkt als Tausenderpunkt ("1.500").
export const punktAlsKomma = (str: string): string => (/^\d*\.\d{1,2}$/.test(str) ? str.replace(".", ",") : str);

/** Darstellung nach dem Verlassen des Felds, immer mit zwei Nachkommastellen; leer bleibt leer. */
export const formatBetragEingabe = (str: string): string =>
  str === "" ? "" : formatKursInput(parseBetrag(punktAlsKomma(str)));

export const hatZielAnteil = (p: { zielAnteil: number | null }): boolean => p.zielAnteil !== null && p.zielAnteil > 0;

// Positionen mit Zielanteil bekommen den (ggf. überschriebenen) Kurs und den daraus folgenden Wert.
export function positionenMitEingabeKurs(
  positionen: readonly AktuellePosition[],
  kursStr: Readonly<Record<string, string>>,
): AktuellePosition[] {
  return positionen.map((p) => {
    if (!hatZielAnteil(p)) return p;
    const kurs = effektiverKurs(kursStr[p.id]);
    // Wie bisher `anteile * kurs`: fehlende Werte (null) zählen als 0.
    return { ...p, kurs, wert: Number(p.anteile) * Number(kurs) };
  });
}
