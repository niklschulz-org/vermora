import { MONAT_NAMEN } from "./monat.ts";

// Gültige Tausendergruppen vor dem Komma, z. B. "1.234" oder "-12.345.678".
const MIT_TAUSENDERPUNKTEN = /^\s*[+-]?\d{1,3}(\.\d{3})+$/;

// Zahleneingabe der Masken. Das erste Komma ist das Dezimalzeichen; davor dürfen Tausenderpunkte
// stehen ("1.234,56" -> 1234.56), aber nur in gültigen Dreiergruppen ("1.23,5" -> NaN).
// Ohne Komma gilt ein Punkt wie bisher als Dezimalzeichen ("12.5" -> 12.5, "1.234" -> 1.234): Die
// Masken füllen gespeicherte Werte mit Punkt vor, die sich so unverändert wieder speichern lassen.
// Ungültiges ergibt NaN (die Maske zeigt dann einen Fehler).
export function parseNum(v: unknown): number {
  const text = String(v);
  const komma = text.indexOf(",");
  if (komma === -1) return Number(text);
  const vorKomma = text.slice(0, komma);
  const nachKomma = text.slice(komma + 1);
  if (!vorKomma.includes(".")) return Number(`${vorKomma}.${nachKomma}`);
  if (!MIT_TAUSENDERPUNKTEN.test(vorKomma)) return NaN;
  return Number(`${vorKomma.replace(/\./g, "")}.${nachKomma}`);
}

// Feld „Anteile“: nur 0 oder positive Zahlen, auch mit Nachkommastellen ("12", "12,5", "1.234,5").
export const anteileEingabeErlaubt = (str: string): boolean =>
  /^(\d*([.,]\d*)?|\d{1,3}(\.\d{0,3})+(,\d*)?)$/.test(str);

/** Namen der Positionen, bei denen Anteile eingetragen sind, der Kurs aber fehlt. */
export function positionenOhneKurs(
  werte: readonly { name: string; anteile: number | null; kurs: number | null }[],
): string[] {
  return werte.filter((w) => w.anteile !== null && w.kurs === null).map((w) => w.name);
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
