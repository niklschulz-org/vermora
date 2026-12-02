import { depotWert } from "./berechnungen.js";
import { aktuellePositionenMitBestand } from "./aktuellePositionen.js";
import { berechnePositionInvestitionsVerlauf } from "./investition.js";
import { depotMonate } from "./monatsauswahl.js";
import { vergleichMitVormonat } from "./vergleich.js";

// Kennzahlen des Depot-Tabs (aus DepotTab.jsx ausgelagert, Verhalten unverändert).

// Ab dieser Abweichung (Prozentpunkte) vom Zielanteil zeigt der Depot-Tab einen Hinweis.
export const ZIEL_ABWEICHUNG_GRENZE = 5;

// Wert einer Position in einem Monat für die Monatstabelle; ohne Anteile oder Kurs: kein Wert.
export function positionsWertImMonat(entry, positionId) {
  const p = entry.positionen[positionId];
  return p && p.anteile != null && p.kurs != null ? p.anteile * p.kurs : undefined;
}

// Headline/Kennzahlen beziehen sich nur auf Monate mit echtem Depot-Bestand (Anteile+Kurs bekannt) —
// ein Monat, der nur eine Investition ohne Anteile/Kurs enthält, zählt hier bewusst noch nicht mit.
// Liefert null, wenn es noch keinen solchen Monat gibt.
export function depotKennzahlen(entries, positionen) {
  const depotHistorie = depotMonate(entries);
  if (depotHistorie.length === 0) return null;

  const prevEntry = depotHistorie[depotHistorie.length - 2] || depotHistorie[depotHistorie.length - 1];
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
