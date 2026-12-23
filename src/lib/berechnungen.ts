import { resolveFarbe } from "./farben.ts";
import { normalizeDepotFarbe } from "./farbKeys.ts";
import type { Eintrag } from "./typen.ts";

export const round = (n: number, d: number): number => Math.round(n * 10 ** d) / 10 ** d;

/** Wert einer Position: Anteile × Kurs. Fehlt eines davon, ist er unbekannt (`null`). */
export const bekannterWert = (p: { anteile: number | null; kurs: number | null } | null | undefined): number | null =>
  p && p.anteile != null && p.kurs != null ? p.anteile * p.kurs : null;

// In Summen zählt eine Position ohne bekannten Wert als 0 (s. Plan, Beobachtung b).
export const positionsWert = (p: { anteile: number | null; kurs: number | null } | null | undefined): number =>
  bekannterWert(p) ?? 0;

export const depotWert = (entry: Partial<Pick<Eintrag, "positionen">>): number =>
  Object.values(entry.positionen || {}).reduce((sum, p) => sum + positionsWert(p), 0);

/** Was bei einer Position im Depot fehlt. */
export type DepotLuecke = "Anteile" | "Kurs" | "Anteile und Kurs";

/**
 * Lücken im Depot eines Monats (ADR 0015 und 0016). Eine Position hat eine Lücke, wenn
 * - nur Anteile oder nur der Kurs eingetragen ist, oder
 * - beides fehlt (zum Beispiel nur eine Investition), obwohl im Depot sonst ein Stand steht.
 * Ein Monat ganz ohne Depotstand (leeres Depot oder nur Investitionen) hat keine Lücke.
 */
export function luckenImDepot(
  positionen: Readonly<Record<string, { anteile: number | null; kurs: number | null } | null | undefined>> | null | undefined,
): { positionId: string; fehlt: DepotLuecke }[] {
  const liste = Object.entries(positionen || {}).filter(
    (eintrag): eintrag is [string, { anteile: number | null; kurs: number | null }] => !!eintrag[1],
  );
  const hatStand = liste.some(([, p]) => bekannterWert(p) !== null);
  return liste.flatMap(([positionId, p]): { positionId: string; fehlt: DepotLuecke }[] => {
    if (p.anteile == null && p.kurs != null) return [{ positionId, fehlt: "Anteile" }];
    if (p.anteile != null && p.kurs == null) return [{ positionId, fehlt: "Kurs" }];
    if (p.anteile == null && p.kurs == null && hatStand) return [{ positionId, fehlt: "Anteile und Kurs" }];
    return [];
  });
}

/**
 * Das Depot eines Monats ist unvollständig, sobald eine Position eine Lücke hat (s. `luckenImDepot`).
 * Solche Monate zählen nicht in die Berechnungen. Ein leeres Depot oder eine reine Investition ist
 * dagegen vollständig.
 */
export const istDepotUnvollstaendig = (entry: Partial<Pick<Eintrag, "positionen">>): boolean =>
  luckenImDepot(entry.positionen).length > 0;

// Eine Position "hat Bestand" für einen Monat nur, wenn Anteile UND Kurs bekannt sind — nicht schon,
// wenn nur eine Investition eingetragen wurde (die allein ergibt keinen berechenbaren Wert). Wird
// überall dort gebraucht, wo ein Monat als "echter" Depot-Datenpunkt zählen soll (Charts, Karten,
// Stand-Datum) statt als reiner Investitions-Vormerkposten.
export const hatEchtenDepotBestand = (entry: Partial<Pick<Eintrag, "positionen">>): boolean =>
  !istDepotUnvollstaendig(entry) && Object.values(entry.positionen || {}).some((p) => bekannterWert(p) !== null);

// Kein Wert (null) zählt in der Summe wie 0.
export const kontenGesamt = (entry: Partial<Pick<Eintrag, "konten">>): number =>
  Object.values(entry.konten || {}).reduce<number>((sum, v) => sum + (v || 0), 0);

export const gesamtWert = (entry: Partial<Pick<Eintrag, "konten" | "positionen">>): number =>
  depotWert(entry) + kontenGesamt(entry);

/** Ist im Depot mindestens ein Wert erfasst (Anteile und Kurs)? Eine eingetragene 0 zählt als Wert. */
export const hatDepotWert = (entry: Partial<Pick<Eintrag, "positionen">>): boolean =>
  Object.values(entry.positionen || {}).some((p) => bekannterWert(p) !== null);

const hatKontoWert = (entry: Partial<Pick<Eintrag, "konten">>): boolean =>
  Object.values(entry.konten || {}).some((v) => v != null);

// Für Tabellen (ADR 0017): Eine Summe ohne einen einzigen Wert ist „kein Wert“ („–“), nicht 0.
// Ein unvollständiger Monat zeigt außerdem keinen Depot- und keinen Gesamtwert.
export const depotWertOderNull = (entry: Partial<Pick<Eintrag, "positionen">>): number | null =>
  istDepotUnvollstaendig(entry) || !hatDepotWert(entry) ? null : depotWert(entry);

export const kontenGesamtOderNull = (entry: Partial<Pick<Eintrag, "konten">>): number | null =>
  hatKontoWert(entry) ? kontenGesamt(entry) : null;

export const gesamtWertOderNull = (entry: Partial<Pick<Eintrag, "konten" | "positionen">>): number | null =>
  istDepotUnvollstaendig(entry) || (!hatDepotWert(entry) && !hatKontoWert(entry)) ? null : gesamtWert(entry);

/** Zweistelliges Jahr eines Monats, z. B. "Jun 26" -> "26". */
export const jahrVon = (monat: string): string | undefined => monat.split(" ")[1];

export function depotFarbe(farbe?: unknown): string {
  return `var(--${normalizeDepotFarbe(farbe)})`;
}

// Farben werden ausschließlich in der Verwaltung vergeben (kein index-basiertes Auto-Fallback mehr).
const farbeVon = (eintrag: { farbe?: unknown } | null | undefined): string => resolveFarbe(eintrag?.farbe);
export { farbeVon as farbeFuerKonto, farbeVon as farbeFuerPosition };
