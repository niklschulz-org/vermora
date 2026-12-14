import type { AktuellePosition } from "./aktuellePositionen.ts";
import { alsEingabe, parseNum } from "./eingabeHelpers.ts";
import { positionsWert } from "./berechnungen.ts";

// Eingaben des Rebalancing-Rechners (aus RebalancingModal.tsx ausgelagert, Verhalten unverändert).

// Liest wie die Masken (parseNum); ungültige Eingaben ergeben hier 0 statt NaN.
export function parseBetrag(str: string): number {
  const n = parseNum(str.trim());
  return Number.isFinite(n) ? n : 0;
}

export function formatKursInput(n: number): string {
  return alsEingabe(n.toFixed(2));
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

/** Darstellung nach dem Verlassen des Felds, immer mit zwei Nachkommastellen; leer bleibt leer. */
export const formatBetragEingabe = (str: string): string =>
  str === "" ? "" : formatKursInput(parseBetrag(str));

export const hatZielAnteil = (p: { zielAnteil: number | null }): boolean => p.zielAnteil !== null && p.zielAnteil > 0;

// Positionen mit Zielanteil bekommen den (ggf. überschriebenen) Kurs und den daraus folgenden Wert.
export function positionenMitEingabeKurs(
  positionen: readonly AktuellePosition[],
  kursStr: Readonly<Record<string, string>>,
): AktuellePosition[] {
  return positionen.map((p) => {
    if (!hatZielAnteil(p)) return p;
    const kurs = effektiverKurs(kursStr[p.id]);
    return { ...p, kurs, wert: positionsWert({ anteile: p.anteile, kurs }) };
  });
}
