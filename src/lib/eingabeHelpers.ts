import { luckenImDepot, type DepotLuecke } from "./berechnungen.ts";
import { MONAT_NAMEN } from "./monat.ts";

// Gültige Tausendergruppen vor dem Komma, z. B. "1.234" oder "-12.345.678".
const MIT_TAUSENDERPUNKTEN = /^\s*[+-]?\d{1,3}(\.\d{3})+$/;

// Ohne Komma sind Punkte nur dann Tausenderpunkte, wenn gültige Dreiergruppen dastehen und die
// Zahl nicht mit 0 beginnt ("1.500" -> 1500, aber "0.500" -> 0.5).
const NUR_TAUSENDERPUNKTE = /^\s*[+-]?[1-9]\d{0,2}(\.\d{3})+\s*$/;

// Zahleneingabe, gleich für alle Masken und den Rechner (ADR 0014). Das erste Komma ist das
// Dezimalzeichen; davor dürfen Tausenderpunkte stehen ("1.234,56" -> 1234.56), aber nur in gültigen
// Dreiergruppen ("1.23,5" -> NaN). Ohne Komma: "1.500" -> 1500, "12.5" -> 12.5.
// Ungültiges ergibt NaN (die Maske zeigt dann einen Fehler). Erlaubt sind nur Ziffern, ein Vorzeichen,
// Komma und Punkt: Schreibweisen wie "1e3", "0x10" oder "Infinity" sind ungültig.
export function parseNum(v: unknown): number {
  const text = String(v);
  if (!/^\s*[+-]?[\d.,]*\s*$/.test(text)) return NaN;
  const zahl = leseZahl(text);
  return Number.isFinite(zahl) ? zahl : NaN;
}

function leseZahl(text: string): number {
  const komma = text.indexOf(",");
  if (komma === -1) return Number(NUR_TAUSENDERPUNKTE.test(text) ? text.replace(/\./g, "") : text);
  const vorKomma = text.slice(0, komma);
  const nachKomma = text.slice(komma + 1);
  if (!vorKomma.includes(".")) return Number(`${vorKomma}.${nachKomma}`);
  if (!MIT_TAUSENDERPUNKTEN.test(vorKomma)) return NaN;
  return Number(`${vorKomma.replace(/\./g, "")}.${nachKomma}`);
}

/**
 * Gespeicherter Wert für ein Eingabefeld: immer mit Komma. Mit Punkt würde z. B. 1.234 beim
 * Speichern als Tausenderzahl gelesen.
 */
export function alsEingabe(wert: number | string): string {
  let text = String(wert);
  // Sehr kleine Zahlen schreibt JavaScript als "1e-7"; das wäre keine gültige Eingabe.
  if (typeof wert === "number" && text.includes("e-")) text = wert.toFixed(20).replace(/\.?0+$/, "");
  return text.replace(".", ",");
}

/** Ganzer Betrag in einem Konto-, Kurs- oder Investitionsfeld bekommt „,00“ ("500" -> "500,00"); alles andere bleibt, wie es ist. */
export function mitCent(roh: string): string {
  const text = roh.trim();
  return /^[+-]?\d+$/.test(text) || NUR_TAUSENDERPUNKTE.test(text) ? `${text},00` : roh;
}

// Feld „Anteile“: nur 0 oder positive Zahlen, auch mit Nachkommastellen ("12", "12,5", "1.234,5").
export const anteileEingabeErlaubt = (str: string): boolean =>
  /^(\d*([.,]\d*)?|\d{1,3}(\.\d{0,3})+(,\d*)?)$/.test(str);

/**
 * Positionen mit Lücke und was davon fehlt (Regel: `luckenImDepot`): nur Anteile oder nur Kurs.
 */
export function unvollstaendigePositionen(
  werte: readonly { name: string; anteile: number | null; kurs: number | null }[],
): { name: string; fehlt: DepotLuecke }[] {
  const nachNummer = Object.fromEntries(werte.map((w, i) => [String(i), w]));
  return luckenImDepot(nachNummer).map((l) => ({ name: werte[Number(l.positionId)]!.name, fehlt: l.fehlt }));
}

export function jahreOptionen(): string[] {
  const jetzt = new Date().getFullYear();
  const jahre: string[] = [];
  for (let j = jetzt - 3; j <= jetzt + 1; j += 1) jahre.push(String(j).slice(2));
  return jahre;
}

// Gesperrter Monat (über den Stift geöffnet) oder sonst der aktuelle Monat, z. B. { name: "Jun", jahr: "26" }.
export function startMonat(lockedMonat: string | null): { name: string; jahr: string } {
  if (lockedMonat !== null) {
    const [name = "", jahr = ""] = lockedMonat.split(" ");
    return { name, jahr };
  }
  const jetzt = new Date();
  return { name: MONAT_NAMEN[jetzt.getMonth()] ?? "Jan", jahr: String(jetzt.getFullYear()).slice(2) };
}

// Meldung für die Masken, wenn Speichern scheitert.
export const fehlertext = (e: unknown): string => (e instanceof Error && e.message ? e.message : "Speichern fehlgeschlagen.");

export const ZAHLEN_FEHLER = "Bitte nur gültige Zahlen eingeben.";

// Steht etwas im Feld, das sich nicht als Zahl lesen lässt? Ein leeres Feld ist kein Fehler.
export function istKeineZahl(roh: string | undefined): boolean {
  const text = (roh ?? "").trim();
  return text !== "" && Number.isNaN(parseNum(text));
}
