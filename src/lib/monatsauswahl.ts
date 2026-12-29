import { gesamtWertOderNull, hatEchtenDepotBestand } from "./berechnungen.ts";
import { fmtDatumLang } from "./format.ts";
import { letzterTagDesMonats } from "./monat.ts";
import type { Eintrag } from "./typen.ts";

type Werte = Partial<Pick<Eintrag, "konten" | "positionen">>;

// Welche Monate wo zählen (aus App.tsx und den Tabs ausgelagert, Verhalten unverändert).
//
// Die Monatsübersicht in Konten- und Depot-Tab zeigt jeden Monat, der irgendwo Werte hat (auch nur
// auf der jeweils anderen Seite) — so lässt sich z. B. ein Monat, der bisher nur Konto-Werte hatte,
// im Depot-Tab per Bearbeiten-Stift nachträglich um Depot-Werte ergänzen. Headline/Kennzahlen der
// Tabs beziehen sich dagegen nur auf Monate mit tatsächlichen Werten für ihren eigenen Bereich. Die
// Übersicht blendet Monate aus, die in beiden Bereichen leer sind, damit ein solcher „leerer" Monat
// nicht als 0 €-Stand erscheint. Depot-Monate zählen nur mit echtem Bestand (Anteile+Kurs) — eine
// reine Investition ohne Bestand ist noch kein verlässlicher Depot-Datenpunkt.

export const hatKontenWerte = (entry: Werte): boolean => Object.keys(entry.konten || {}).length > 0;

export const hatIrgendwelcheWerte = (entry: Werte): boolean =>
  Object.keys(entry.konten || {}).length > 0 || Object.keys(entry.positionen || {}).length > 0;

// Monat mit mindestens einem Wert (ein Kontostand oder eine Position mit Anteilen und Kurs): zählt
// für Gesamtvermögen, Diagramme und das Stand-Datum, mit dem, was eingetragen ist (ADR 0023).
export const istVerlaesslicherMonat = (entry: Werte): boolean => gesamtWertOderNull(entry) !== null;

export const kontenMonate = <T extends Werte>(entries: readonly T[]): T[] => entries.filter(hatKontenWerte);

export const depotMonate = <T extends Werte>(entries: readonly T[]): T[] => entries.filter(hatEchtenDepotBestand);

export const sichtbareMonate = <T extends Werte>(entries: readonly T[]): T[] => entries.filter(hatIrgendwelcheWerte);

export const verlaesslicheMonate = <T extends Werte>(entries: readonly T[]): T[] => entries.filter(istVerlaesslicherMonat);

// "Stand"-Datum oben rechts: letzter Tag des letzten relevanten Monats des aktiven Tabs. Eine reine
// Investition (ohne Anteile/Kurs) soll das Datum nicht schon auf sich ziehen.
export function standDatumFuerTab(entries: readonly Eintrag[], tab: string): string {
  const relevante =
    tab === "konten" ? kontenMonate(entries) : tab === "depot" ? depotMonate(entries) : verlaesslicheMonate(entries);
  const letzter = relevante[relevante.length - 1];
  return letzter ? fmtDatumLang(letzterTagDesMonats(letzter.monat)) : "–";
}
