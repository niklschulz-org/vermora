import { farbeFuerPosition, hatEchtenDepotBestand } from "./berechnungen.js";
import { getPositionIcon } from "./positionIcons.js";

// Liefert den zuletzt bekannten Depot-Bestand (Anteile+Kurs) pro Position, angereichert um
// Konfig-Daten (Name, Icon, Farbe, Zielanteil) aus der Verwaltung. Genutzt vom Depot-Tab
// (Kennzahlen/Tabelle) und vom Rebalancing-Rechner im globalen Menü (nicht mehr an den
// Depot-Tab gebunden, daher unabhängig vom aktuell aktiven Tab nutzbar).
export function aktuellePositionenMitBestand(entries, positionen) {
  const depotHistorie = entries.filter(hatEchtenDepotBestand);
  if (depotHistorie.length === 0) return [];
  const last = depotHistorie[depotHistorie.length - 1];
  const positionenById = Object.fromEntries(positionen.map((p) => [p.id, p]));
  return Object.entries(last.positionen || {}).map(([id, werte]) => {
    const config = positionenById[id] || { name: id, kuerzel: "", icon: "globe" };
    return {
      id,
      name: config.name,
      kuerzel: config.kuerzel,
      icon: getPositionIcon(config.icon),
      color: farbeFuerPosition(config),
      anteile: werte.anteile,
      kurs: werte.kurs,
      wert: werte.anteile * werte.kurs,
      zielAnteil: config.zielAnteil ?? null,
    };
  });
}
