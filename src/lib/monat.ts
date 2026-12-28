export const MONAT_NAMEN = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"] as const;

// Unbekannter Monatsname ergibt -1 (wie indexOf).
const monatsIndex = (name: string | undefined): number => MONAT_NAMEN.findIndex((n) => n === name);

export function monatSortKey(monat: string): number {
  const [name, jahr] = monat.split(" ");
  return Number(jahr) * 12 + monatsIndex(name);
}

// Ohne eigenen Schlüssel wird nach `monat` sortiert.
function monatVon(e: unknown): string {
  if (typeof e === "object" && e !== null && "monat" in e && typeof e.monat === "string") return e.monat;
  throw new TypeError("Eintrag ohne Monat");
}

export function sortByMonat<T>(entries: readonly T[], key: (e: T) => string = monatVon): T[] {
  return [...entries].sort((a, b) => monatSortKey(key(a)) - monatSortKey(key(b)));
}

// Speicherformat der Datenbank (ADR 0006): "Jun 26" <-> "2026-06". Die Anzeige bleibt "Jun 26".
// Unbekannte Formate werfen einen Fehler, statt still einen falschen Monat zu speichern.
export function monatZuSchluessel(monat: string): string {
  const treffer = /^(\S+) (\d{2})$/.exec(monat);
  const index = treffer ? monatsIndex(treffer[1]) : -1;
  if (!treffer || index === -1) throw new Error(`Ungültiger Monat: "${monat}"`);
  return `20${treffer[2]}-${String(index + 1).padStart(2, "0")}`;
}

export function schluesselZuMonat(schluessel: string): string {
  const treffer = /^20(\d{2})-(\d{2})$/.exec(schluessel);
  const name = treffer ? MONAT_NAMEN[Number(treffer[2]) - 1] : undefined;
  if (!treffer || name === undefined) throw new Error(`Ungültiger Monatsschlüssel: "${schluessel}"`);
  return `${name} ${treffer[1]}`;
}

const MONAT_LANG = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

// Ausgeschrieben für Sätze, z. B. "Dez 26" -> "Dezember 2026".
export function monatLang(monat: string): string {
  const [name, jahr] = monat.split(" ");
  return `${MONAT_LANG[monatsIndex(name)] ?? name} 20${jahr}`;
}

// Letzter Kalendertag des angegebenen Monats, z. B. "Jun 26" -> Date(2026, 5, 30).
export function letzterTagDesMonats(monat: string): Date {
  const [name, jahrKurz] = monat.split(" ");
  const jahr = 2000 + Number(jahrKurz);
  return new Date(jahr, monatsIndex(name) + 1, 0);
}
