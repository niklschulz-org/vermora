export const MONAT_NAMEN = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

export function monatSortKey(monat) {
  const [name, jahr] = monat.split(" ");
  const monatIndex = MONAT_NAMEN.indexOf(name);
  return Number(jahr) * 12 + monatIndex;
}

export function sortByMonat(entries, key = (e) => e.monat) {
  return [...entries].sort((a, b) => monatSortKey(key(a)) - monatSortKey(key(b)));
}

// Letzter Kalendertag des angegebenen Monats, z. B. "Jun 26" -> Date(2026, 5, 30).
export function letzterTagDesMonats(monat) {
  const [name, jahrKurz] = monat.split(" ");
  const monatIndex = MONAT_NAMEN.indexOf(name);
  const jahr = 2000 + Number(jahrKurz);
  return new Date(jahr, monatIndex + 1, 0);
}
