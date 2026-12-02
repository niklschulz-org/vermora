import { hatEchtenDepotBestand } from "./berechnungen.js";
import { fmtDatumLang } from "./format.js";
import { letzterTagDesMonats } from "../../shared/monat.js";

// Welche Monate wo zählen (aus App.jsx und den Tabs ausgelagert, Verhalten unverändert).
//
// Die Monatsübersicht in Konten- und Depot-Tab zeigt jeden Monat, der irgendwo Werte hat (auch nur
// auf der jeweils anderen Seite) — so lässt sich z. B. ein Monat, der bisher nur Konto-Werte hatte,
// im Depot-Tab per Bearbeiten-Stift nachträglich um Depot-Werte ergänzen. Headline/Kennzahlen der
// Tabs beziehen sich dagegen nur auf Monate mit tatsächlichen Werten für ihren eigenen Bereich. Die
// Übersicht blendet Monate aus, die in beiden Bereichen leer sind, damit ein solcher „leerer" Monat
// nicht als 0 €-Stand erscheint. Depot-Monate zählen nur mit echtem Bestand (Anteile+Kurs) — eine
// reine Investition ohne Bestand ist noch kein verlässlicher Depot-Datenpunkt.

export const hatKontenWerte = (entry) => Object.keys(entry.konten || {}).length > 0;

export const hatIrgendwelcheWerte = (entry) =>
  Object.keys(entry.konten || {}).length > 0 || Object.keys(entry.positionen || {}).length > 0;

// Monat mit Konten-Werten oder echtem Depot-Bestand: zählt für Diagramme und das Stand-Datum.
export const istVerlaesslicherMonat = (entry) => hatKontenWerte(entry) || hatEchtenDepotBestand(entry);

export const kontenMonate = (entries) => entries.filter(hatKontenWerte);

export const depotMonate = (entries) => entries.filter(hatEchtenDepotBestand);

export const sichtbareMonate = (entries) => entries.filter(hatIrgendwelcheWerte);

export const verlaesslicheMonate = (entries) => entries.filter(istVerlaesslicherMonat);

// "Stand"-Datum oben rechts: letzter Tag des letzten relevanten Monats des aktiven Tabs. Eine reine
// Investition (ohne Anteile/Kurs) soll das Datum nicht schon auf sich ziehen.
export function standDatumFuerTab(entries, tab) {
  const relevante =
    tab === "konten" ? kontenMonate(entries) : tab === "depot" ? depotMonate(entries) : verlaesslicheMonate(entries);
  return relevante.length ? fmtDatumLang(letzterTagDesMonats(relevante[relevante.length - 1].monat)) : "–";
}
