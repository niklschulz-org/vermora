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

// Letzter Kalendertag des angegebenen Monats, z. B. "Jun 26" -> Date(2026, 5, 30).
export function letzterTagDesMonats(monat: string): Date {
  const [name, jahrKurz] = monat.split(" ");
  const jahr = 2000 + Number(jahrKurz);
  return new Date(jahr, monatsIndex(name) + 1, 0);
}
