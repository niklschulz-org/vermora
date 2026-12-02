// Ersetzt nur das erste Komma; Tausenderpunkte ("1.234,56") ergeben NaN (s. Plan, Beobachtung a).
export const parseNum = (v: unknown): number => Number(String(v).replace(",", "."));

export function jahreOptionen(): string[] {
  const jetzt = new Date().getFullYear();
  const jahre: string[] = [];
  for (let j = jetzt - 3; j <= jetzt + 1; j += 1) jahre.push(String(j).slice(2));
  return jahre;
}
