import type { LucideIcon } from "lucide-react";
import { farbeFuerPosition, hatEchtenDepotBestand } from "./berechnungen.ts";
import { getPositionIcon } from "./positionIcons.ts";
import { sortByMonat } from "./monat.ts";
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

// Zuletzt eingetragener Kurs einer Position, auch wenn er in einem früheren Monat steht.
const letzterKurs = (entries: readonly Eintrag[], id: string): number | null =>
  sortByMonat(entries).reduce<number | null>((kurs, e) => e.positionen[id]?.kurs ?? kurs, null);

// Für den Rechner kommen aktive Positionen mit Zielanteil dazu, die im letzten Bestand fehlen (z. B.
// neu angelegt, noch ohne Anteile). Der Kurs ist der letzte verfügbare und füllt das Feld vor.
export function positionenFuerRebalancing(entries: readonly Eintrag[], positionen: readonly Position[]): AktuellePosition[] {
  const mitBestand = aktuellePositionenMitBestand(entries, positionen);
  const vorhanden = new Set(mitBestand.map((p) => p.id));
  const fehlende = positionen
    .filter((p) => p.aktiv !== false && !vorhanden.has(p.id) && p.zielAnteil !== null && p.zielAnteil > 0)
    .map((p): AktuellePosition => ({
      id: p.id,
      name: p.name,
      kuerzel: p.kuerzel,
      icon: getPositionIcon(p.icon),
      color: farbeFuerPosition(p),
      anteile: null,
      kurs: null,
      wert: 0,
      zielAnteil: p.zielAnteil,
    }));
  return [...mitBestand, ...fehlende].map((p) => (p.kurs !== null ? p : { ...p, kurs: letzterKurs(entries, p.id) }));
}
