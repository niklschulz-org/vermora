import type { LucideIcon } from "lucide-react";
import { farbeFuerPosition, hatEchtenDepotBestand } from "./berechnungen.ts";
import { getPositionIcon } from "./positionIcons.ts";
import type { Eintrag, Position } from "./typen.ts";

export interface AktuellePosition {
  id: string;
  name: string;
  kuerzel: string;
  icon: LucideIcon;
  color: string;
  anteile: number | null;
  kurs: number | null;
  wert: number;
  zielAnteil: number | null;
}

// Ersatz, wenn eine Position im Monat vorkommt, aber nicht (mehr) in der Verwaltung steht.
interface PositionsKonfig {
  name: string;
  kuerzel: string;
  icon: string;
  farbe?: string;
  zielAnteil?: number | null;
}

// Liefert den zuletzt bekannten Depot-Bestand (Anteile+Kurs) pro Position, angereichert um
// Konfig-Daten (Name, Icon, Farbe, Zielanteil) aus der Verwaltung. Genutzt vom Depot-Tab
// (Kennzahlen/Tabelle) und vom Rebalancing-Rechner im globalen Menü (nicht mehr an den
// Depot-Tab gebunden, daher unabhängig vom aktuell aktiven Tab nutzbar).
export function aktuellePositionenMitBestand(entries: readonly Eintrag[], positionen: readonly Position[]): AktuellePosition[] {
  const depotHistorie = entries.filter(hatEchtenDepotBestand);
  const last = depotHistorie[depotHistorie.length - 1];
  if (!last) return [];
  const positionenById: Record<string, Position> = Object.fromEntries(positionen.map((p) => [p.id, p]));
  return Object.entries(last.positionen || {}).map(([id, werte]) => {
    const config: PositionsKonfig = positionenById[id] || { name: id, kuerzel: "", icon: "globe" };
    return {
      id,
      name: config.name,
      kuerzel: config.kuerzel,
      icon: getPositionIcon(config.icon),
      color: farbeFuerPosition(config),
      anteile: werte.anteile,
      kurs: werte.kurs,
      // Wie bisher `anteile * kurs`: fehlende Werte (null) zählen als 0.
      wert: Number(werte.anteile) * Number(werte.kurs),
      zielAnteil: config.zielAnteil ?? null,
    };
  });
}
