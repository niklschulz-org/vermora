import { depotWert } from "./berechnungen.ts";
import { aktuellePositionenMitBestand, type AktuellePosition } from "./aktuellePositionen.ts";
import { berechnePositionInvestitionsVerlauf } from "./investition.ts";
import { depotMonate } from "./monatsauswahl.ts";
import { vergleichMitVormonat, type Vergleich } from "./vergleich.ts";
import type { Eintrag, Position } from "./typen.ts";

export interface PositionMitAnteil extends AktuellePosition {
  anteilAmDepot: number;
}

export interface PositionMitInvestition extends AktuellePosition {
  kumInvestition: number;
  kumKursgewinn: number;
}

export interface DepotKennzahlen extends Vergleich {
  gesamt: number;
  prevGesamt: number;
  positionenMitAnteil: PositionMitAnteil[];
  zielAbweichung: boolean;
  positionenMitInvestition: PositionMitInvestition[];
  gesamtInvestition: number;
  gesamtKursgewinn: number;
  gesamtRendite: number | null;
  investitionAnteilProzent: number;
}

// Kennzahlen des Depot-Tabs (aus DepotTab.tsx ausgelagert, Verhalten unverändert).

// Ab dieser Abweichung (Prozentpunkte) vom Zielanteil zeigt der Depot-Tab einen Hinweis.
export const ZIEL_ABWEICHUNG_GRENZE = 5;

// Wert einer Position in einem Monat für die Monatstabelle; ohne Anteile oder Kurs: kein Wert.
export function positionsWertImMonat(entry: Eintrag, positionId: string): number | undefined {
  const p = entry.positionen[positionId];
  return p && p.anteile != null && p.kurs != null ? p.anteile * p.kurs : undefined;
}

// Headline/Kennzahlen beziehen sich nur auf Monate mit echtem Depot-Bestand (Anteile+Kurs bekannt) —
// ein Monat, der nur eine Investition ohne Anteile/Kurs enthält, zählt hier bewusst noch nicht mit.
// Liefert null, wenn es noch keinen solchen Monat gibt.
export function depotKennzahlen(entries: readonly Eintrag[], positionen: readonly Position[]): DepotKennzahlen | null {
  const depotHistorie = depotMonate(entries);
  const letzter = depotHistorie[depotHistorie.length - 1];
  if (!letzter) return null;

  const prevEntry = depotHistorie[depotHistorie.length - 2] || letzter;
  const positions = aktuellePositionenMitBestand(entries, positionen);
  const gesamt = positions.reduce((s, p) => s + p.wert, 0);
  const prevGesamt = depotWert(prevEntry);
  const { delta, deltaPct, isUp } = vergleichMitVormonat(gesamt, prevGesamt);

  const positionenMitAnteil = positions.map((p) => ({
    ...p,
    anteilAmDepot: gesamt ? (p.wert / gesamt) * 100 : 0,
  }));
  const zielAbweichung = positionenMitAnteil.some(
    (p) => p.zielAnteil !== null && Math.abs(p.anteilAmDepot - p.zielAnteil) > ZIEL_ABWEICHUNG_GRENZE
  );

  // Gesamt wird bewusst aus den aktuell gelisteten Positionen aufsummiert (nicht aus der kompletten
  // Historie inkl. evtl. geschlossener Positionen) — konsistent mit der Headline und der Gesamt-Zeile
  // der Positionstabelle.
  const positionenMitInvestition = positions.map((p) => {
    const verlauf = berechnePositionInvestitionsVerlauf(entries, p.id);
    const letzte = verlauf[verlauf.length - 1] || { kumInvestition: 0, kumKursgewinn: 0 };
    return { ...p, kumInvestition: letzte.kumInvestition, kumKursgewinn: letzte.kumKursgewinn };
  });
  const gesamtInvestition = positionenMitInvestition.reduce((s, p) => s + p.kumInvestition, 0);
  const gesamtKursgewinn = positionenMitInvestition.reduce((s, p) => s + p.kumKursgewinn, 0);
  const gesamtRendite = gesamtInvestition !== 0 ? (gesamtKursgewinn / gesamtInvestition) * 100 : null;
  const investitionAnteilProzent = gesamt > 0 ? Math.min(100, Math.max(0, (gesamtInvestition / gesamt) * 100)) : 0;

  return {
    gesamt, prevGesamt, delta, deltaPct, isUp,
    positionenMitAnteil, zielAbweichung, positionenMitInvestition,
    gesamtInvestition, gesamtKursgewinn, gesamtRendite, investitionAnteilProzent,
  };
}
