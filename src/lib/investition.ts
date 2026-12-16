import { bekannterWert, istDepotUnvollstaendig, round } from "./berechnungen.ts";
import type { Eintrag } from "./typen.ts";

export interface VerlaufsZeile {
  monat: string;
  wert: number;
  investition: number;
  kursgewinn: number;
  kumInvestition: number;
  kumKursgewinn: number;
}

// Investition wird pro Position und Monat manuell erfasst (der gespeicherte Kurs ist ein
// Monatsend-Stichtag, nicht der tatsächliche Kaufkurs — die Investitionshöhe lässt sich daher
// nicht aus der Anteile-Differenz herleiten). Der Kursgewinn ergibt sich als Restgröße:
//   Kursgewinn_M = Wert_M - Wert_(M-1) - Investition_M
// Kumuliert gilt dadurch immer: Wert_aktuell = kumulierte Investition + kumulierter Kursgewinn.
//
// Investition und Bestand (Anteile+Kurs) können zeitlich auseinanderfallen: ein ETF-Kauf wird oft
// sofort als Investition erfasst, der aktuelle Kurswert aber erst im Folgemonat nachgetragen. Für
// Monate ohne bekannten Wert (wertFn liefert null) wird kein Kursgewinn berechnet — die Investition
// zählt aber sofort zu kumInvestition. Sobald wieder ein echter Wert vorliegt, wird der Kursgewinn
// über den gesamten Zeitraum seit der letzten bekannten Messung auf einmal nachgeholt (abzüglich
// aller in der Zwischenzeit erfassten Investitionen).
function berechneVerlauf(
  entries: readonly Eintrag[],
  wertFn: (entry: Eintrag) => number | null,
  investitionFn: (entry: Eintrag) => number,
): VerlaufsZeile[] {
  let kumInvestition = 0;
  let kumKursgewinn = 0;
  let letzterBekannterWert = 0;
  let investitionSeitMessung = 0;
  return entries.map((entry) => {
    const wert = wertFn(entry);
    const investition = investitionFn(entry);
    kumInvestition += investition;
    investitionSeitMessung += investition;

    let kursgewinn = 0;
    if (wert !== null) {
      kursgewinn = wert - letzterBekannterWert - investitionSeitMessung;
      kumKursgewinn += kursgewinn;
      letzterBekannterWert = wert;
      investitionSeitMessung = 0;
    }

    return {
      monat: entry.monat,
      wert: wert !== null ? wert : letzterBekannterWert,
      investition,
      kursgewinn,
      kumInvestition,
      kumKursgewinn,
    };
  });
}

export const berechnePositionInvestitionsVerlauf = (entries: readonly Eintrag[], positionId: string): VerlaufsZeile[] =>
  berechneVerlauf(
    entries,
    // Ein unvollständiger Monat liefert keinen Wert; seine Investition zählt aber sofort.
    (entry) => (istDepotUnvollstaendig(entry) ? null : bekannterWert((entry.positionen || {})[positionId])),
    (entry) => {
      const p = (entry.positionen || {})[positionId];
      return p && p.investition ? p.investition : 0;
    }
  );

// Übernahme eines Kaufs aus dem Rechner: zum schon Erfassten des Monats addiert, auf den Cent gerundet.
export const investitionMitKauf = (erfasst: number | null, kauf: number): number => round((erfasst ?? 0) + kauf, 2);
