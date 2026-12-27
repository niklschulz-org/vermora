import { round, depotWert, bekannterWert, kontenGesamt, istDepotUnvollstaendig } from "./berechnungen.ts";
import { kontenMonate, depotMonate } from "./monatsauswahl.ts";
import { genutzteKontoIds, nulleIsolierteNullphasen, type ChartZeile } from "./uebersicht.ts";
import type { Eintrag, Konto, Position } from "./typen.ts";

// Diagrammdaten für „Entwicklung“ auf den Seiten Konten und Depot: je Monat ein Feld pro Konto bzw.
// Position. Gerechnet wird mit denselben Regeln wie auf der Übersicht.

export interface Verlauf {
  /** Konten bzw. Positionen, die irgendwo vorkommen, in der Reihenfolge der Verwaltung. */
  ids: string[];
  zeilen: ChartZeile[];
}

/** Nur Monate mit Konto-Werten, wie die Kopfzahl der Konten-Seite. */
export function kontenVerlauf(entries: readonly Eintrag[], konten: readonly Konto[]): Verlauf {
  const ids = genutzteKontoIds(entries, konten);
  const zeilen = kontenMonate(entries).map((e) => {
    const summe = round(kontenGesamt(e), 2);
    const zeile: ChartZeile = { monat: e.monat, Depot: null, Konten: summe, Gesamt: summe };
    ids.forEach((id) => { zeile[id] = e.konten[id] ?? 0; });
    return zeile;
  });
  ids.forEach((id) => nulleIsolierteNullphasen(zeilen, id));
  return { ids, zeilen };
}

/** Nur Monate mit vollständigem Depot-Stand; ein unvollständiger Monat fehlt wie auf der Übersicht (ADR 0016). */
export function depotVerlauf(entries: readonly Eintrag[], positionen: readonly Position[]): Verlauf {
  const ids = positionen.filter((p) => entries.some((e) => e.positionen[p.id] !== undefined)).map((p) => p.id);
  const zeilen = depotMonate(entries).filter((e) => !istDepotUnvollstaendig(e)).map((e) => {
    const summe = round(depotWert(e), 2);
    const zeile: ChartZeile = { monat: e.monat, Depot: summe, Konten: null, Gesamt: summe };
    ids.forEach((id) => { zeile[id] = round(bekannterWert(e.positionen[id]) ?? 0, 2); });
    return zeile;
  });
  ids.forEach((id) => nulleIsolierteNullphasen(zeilen, id));
  return { ids, zeilen };
}
